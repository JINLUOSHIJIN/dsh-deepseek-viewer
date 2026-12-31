import { buildBrief, briefToMarkdown, plainText } from './brief.js'
import { ViewerError } from './errors.js'
import {
  conversationUrl,
  formatConversationMarkdown,
  formatSearchResults,
  formatSessionList,
} from './format.js'
import {
  cleanText,
  countTotalChars,
  normalizeHistory,
  normalizeSession,
} from './normalize.js'
import { normalizeToken } from './token-store.js'

const ID_PATTERN = /^[A-Za-z0-9_-]{1,160}$/

function clampInt(value, fallback, min, max) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function lower(value) {
  return cleanText(value).toLocaleLowerCase()
}

function snippetAround(text, query, maxLength = 170) {
  // Snippets are reader-facing: strip Markdown syntax and fenced code so a
  // result reads like a sentence instead of "## 核心要点 - **..." noise.
  const source = plainText(cleanText(text))
  const needle = lower(query)
  const haystack = source.toLocaleLowerCase()
  const at = haystack.indexOf(needle)
  if (at < 0) return source.length > maxLength ? `${source.slice(0, maxLength - 1)}…` : source
  const start = Math.max(0, at - 55)
  const end = Math.min(source.length, at + query.length + 95)
  let output = source.slice(start, end)
  if (start > 0) output = `…${output}`
  if (end < source.length) output = `${output}…`
  return output
}

/**
 * One operation layer shared by the four agent tools and the Web workbench.
 * The UI routes and the tools call exactly these methods; only token mutation
 * is user-only and is not exposed to agents.
 */
export class ViewerService {
  constructor({ config, client, tokenStore, preferences, library = null, now = () => Date.now() }) {
    this.config = config
    this.client = client
    this.tokenStore = tokenStore
    this.preferences = preferences
    this.library = library
    this.now = now
    this.cache = {
      sessions: null,
      messages: new Map(),
      inFlight: new Map(),
    }
    this.cacheGeneration = 0
    this.lastError = null
    this.lastValidatedAt = null
  }

  #ttl() {
    return this.config.cacheTtlMs
  }

  #fresh(fetchedAt) {
    return typeof fetchedAt === 'number' && this.#ttl() > 0 && this.now() - fetchedAt < this.#ttl()
  }

  #recordError(error) {
    if (error instanceof ViewerError) {
      this.lastError = { code: error.code, at: this.now() }
    } else {
      this.lastError = { code: 'INTERNAL', at: this.now() }
    }
  }

  clearCache() {
    this.cacheGeneration += 1
    this.cache.sessions = null
    this.cache.messages.clear()
    this.cache.inFlight.clear()
  }

  async #token() {
    try {
      return await this.tokenStore.resolve()
    } catch (error) {
      if (this.config.allowAnonymous === true && error?.code === 'NOT_CONFIGURED') return null
      throw error
    }
  }

  async #listState({ force = false } = {}) {
    const cached = this.cache.sessions
    if (!force && cached !== null && this.#fresh(cached.fetchedAt)) return cached
    try {
      const token = await this.#token()
      const result = await this.client.listConversations(token, {
        pageSize: this.config.pageSize,
        maxConversations: this.config.maxConversations,
      })
      const upstream = result.rows.map((row, index) => normalizeSession(row, index))
      let items
      if (this.library) {
        try {
          items = await this.library.applyUpstreamSessions(upstream)
        } catch {
          items = [...upstream].sort((left, right) => (left.pinned === right.pinned ? (right.updatedAt || 0) - (left.updatedAt || 0) : (left.pinned === true ? -1 : 1)))
        }
      } else {
        items = [...upstream].sort((left, right) => (left.pinned === right.pinned ? (right.updatedAt || 0) - (left.updatedAt || 0) : (left.pinned === true ? -1 : 1)))
      }
      const state = {
        items,
        hasMore: result.hasMore === true,
        fetchedAt: this.now(),
      }
      this.cache.sessions = state
      this.lastError = null
      return state
    } catch (error) {
      this.#recordError(error)
      throw error
    }
  }

  #resolveRef(ref, sessions) {
    let input = typeof ref === 'string' ? ref.trim() : ''
    if (input === '') throw new ViewerError('VALIDATION', '请提供会话 id 或标题。')
    if (/^https?:\/\//i.test(input)) {
      try {
        const url = new URL(input)
        const last = url.pathname.split('/').filter(Boolean).pop()
        if (last) input = decodeURIComponent(last)
      } catch {
        // fall through with the original text
      }
    }
    const byId = sessions.find((session) => session.id === input)
    if (byId !== undefined) return byId
    const needle = lower(input)
    const exact = sessions.filter((session) => lower(session.title) === needle)
    if (exact.length === 1) return exact[0]
    const partial = exact.length > 1 ? exact : sessions.filter((session) => lower(session.title).includes(needle))
    if (partial.length === 1) return partial[0]
    if (partial.length > 1) {
      const candidates = partial.slice(0, 8).map((session) => ({ id: session.id, title: session.title }))
      throw new ViewerError(
        'AMBIGUOUS',
        `「${input}」匹配到 ${partial.length} 个会话，请改用会话 id 或更完整的标题：\n${candidates.map((item) => `- ${item.title} (${item.id})`).join('\n')}`,
        { candidates },
      )
    }
    const available = sessions.slice(0, 8).map((session) => ({ id: session.id, title: session.title }))
    throw new ViewerError(
      'NOT_FOUND',
      `没有找到与「${input}」匹配的会话。可先用 deepseek_viewer_list 查看最近会话的标题和 id。`,
      { available },
    )
  }

  async #history(id, { force = false } = {}) {
    if (!ID_PATTERN.test(id)) throw new ViewerError('VALIDATION', '会话 id 格式不正确。')
    const cached = this.cache.messages.get(id)
    if (!force && cached !== undefined && this.#fresh(cached.fetchedAt)) {
      this.cache.messages.delete(id)
      this.cache.messages.set(id, cached)
      return cached
    }
    if (!force && this.cache.inFlight.has(id)) return await this.cache.inFlight.get(id)
    const generation = this.cacheGeneration
    const task = (async () => {
      try {
        const token = await this.#token()
        const raw = await this.client.getHistory(token, id)
        const messages = normalizeHistory(raw.rows, raw.currentMessageId)
        const entry = { messages, fetchedAt: this.now() }
        if (generation === this.cacheGeneration) {
          this.cache.messages.delete(id)
          this.cache.messages.set(id, entry)
          while (this.cache.messages.size > this.config.maxCacheEntries) {
            const oldest = this.cache.messages.keys().next().value
            if (oldest === undefined) break
            this.cache.messages.delete(oldest)
          }
        }
        this.lastError = null
        return entry
      } catch (error) {
        this.#recordError(error)
        throw error
      } finally {
        // 清空缓存后旧请求可能晚于新请求完成，只能删除仍指向自己的记录。
        if (this.cache.inFlight.get(id) === task) this.cache.inFlight.delete(id)
      }
    })()
    this.cache.inFlight.set(id, task)
    return await task
  }

  async status() {
    const token = await this.tokenStore.describe()
    const preferences = this.preferences ? await this.preferences.load() : null
    const sessions = this.cache.sessions
    let library = null
    if (this.library) {
      await this.library.load()
      const state = this.library.getState()
      library = {
        categories: state.categories.length,
        assignments: Object.keys(state.assignments).length,
        pinned: Object.values(state.pins).filter((value) => value === true).length,
        storageError: this.library.lastError ?? null,
      }
    }
    return {
      connected: token.configured === true || this.config.allowAnonymous === true,
      anonymous: token.configured !== true && this.config.allowAnonymous === true,
      token: {
        configured: token.configured === true,
        writable: token.writable === true,
        source: token.source ?? null,
        available: token.available === true,
      },
      credentialRef: this.config.credentialRef,
      baseUrl: this.config.baseUrl,
      cache: {
        sessions: sessions?.items.length ?? 0,
        messages: this.cache.messages.size,
        sessionsFetchedAt: sessions?.fetchedAt ?? null,
        hasMoreSessions: sessions?.hasMore === true,
      },
      config: {
        pageSize: this.config.pageSize,
        maxConversations: this.config.maxConversations,
        cacheTtlMs: this.config.cacheTtlMs,
        requestTimeoutMs: this.config.requestTimeoutMs,
        maxToolChars: this.config.maxToolChars,
        briefMaxTurns: this.config.briefMaxTurns,
        allowAnonymous: this.config.allowAnonymous,
      },
      preferences,
      library,
      lastValidatedAt: this.lastValidatedAt,
      lastError: this.lastError,
      readOnly: true,
      login: {
        url: 'https://chat.deepseek.com',
        requiresToken: this.config.allowAnonymous !== true,
        instruction: token.configured === true
          ? '已使用网页登录令牌连接。'
          : this.config.allowAnonymous === true
            ? '当前为匿名模式。若接口要求登录，请先在浏览器登录 DeepSeek，再粘贴 userToken。'
            : '请先在浏览器登录 DeepSeek，再粘贴 userToken。',
      },
    }
  }

  async #loadPreferences() {
    if (!this.preferences) return null
    return await this.preferences.load()
  }

  async list({ query = '', limit = 20, force = false } = {}) {
    const state = await this.#listState({ force })
    const needle = lower(query)
    const matched = needle === ''
      ? state.items
      : state.items.filter((session) => lower(session.title).includes(needle))
    const safeLimit = clampInt(limit, 20, 1, 200)
    return {
      sessions: matched.slice(0, safeLimit),
      total: state.items.length,
      matched: matched.length,
      limit: safeLimit,
      hasMore: state.hasMore,
      fetchedAt: state.fetchedAt,
      query: typeof query === 'string' ? query.trim() : '',
    }
  }

  async listForTool({ query = '', limit = 20 } = {}) {
    const result = await this.list({ query, limit })
    return formatSessionList({
      sessions: result.sessions,
      query: result.query,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore,
    })
  }

  async search({ query = '', limit = 10, maxScan = 30, includeThinking = false } = {}) {
    const needleRaw = cleanText(query).trim()
    if (needleRaw === '') throw new ViewerError('VALIDATION', '请输入要搜索的关键词。')
    if (needleRaw.length > 120) throw new ViewerError('VALIDATION', '搜索关键词过长，请控制在 120 个字符以内。')
    const needle = lower(needleRaw)
    const safeLimit = clampInt(limit, 8, 1, 40)
    const safeScan = clampInt(maxScan, 30, 1, 100)
    const state = await this.#listState()
    const titleMatches = state.items.filter((session) => lower(session.title).includes(needle))
    const titleIds = new Set(titleMatches.map((session) => session.id))
    const ordered = [...titleMatches, ...state.items.filter((session) => !titleIds.has(session.id))]
    const candidates = ordered.slice(0, Math.min(safeScan, ordered.length))
    const perConversation = []
    let cursor = 0
    let failedCount = 0
    let fatal = null
    const worker = async () => {
      while (fatal === null) {
        const at = cursor
        cursor += 1
        if (at >= candidates.length) return
        const session = candidates[at]
        try {
          const history = await this.#history(session.id)
          const hits = []
          if (lower(session.title).includes(needle)) {
            hits.push({
              conversationId: session.id,
              title: session.title,
              updatedAt: session.updatedAt,
              pinned: session.pinned === true,
              role: 'title',
              messageIndex: 0,
              messageId: null,
              snippet: session.title,
            })
          }
          let messageHits = 0
          history.messages.forEach((message, index) => {
            if (messageHits >= 3 || hits.length >= 5) return
            const haystack = [cleanText(message.text), includeThinking ? cleanText(message.thinking) : ''].join('\n')
            if (lower(haystack).includes(needle)) {
              hits.push({
                conversationId: session.id,
                title: session.title,
                updatedAt: session.updatedAt,
                pinned: session.pinned === true,
                role: message.role,
                messageIndex: index + 1,
                messageId: message.id,
                snippet: snippetAround(haystack, needleRaw),
              })
              messageHits += 1
            }
          })
          if (hits.length > 0) perConversation.push({ order: at, hits })
        } catch (error) {
          if (error instanceof ViewerError && (error.code === 'TOKEN_INVALID' || error.code === 'NOT_CONFIGURED' || error.code === 'CREDENTIALS_UNAVAILABLE')) {
            fatal = error
            return
          }
          failedCount += 1
        }
      }
    }
    const workers = Array.from({ length: Math.min(3, Math.max(1, candidates.length)) }, () => worker())
    await Promise.all(workers)
    if (fatal !== null) throw fatal
    const all = perConversation.sort((left, right) => left.order - right.order).flatMap((entry) => entry.hits)
    const matches = all.slice(0, safeLimit)
    const result = {
      query: needleRaw,
      matches,
      totalMatches: all.length,
      limit: safeLimit,
      scanned: candidates.length,
      totalCandidates: state.items.length,
      truncatedScan: candidates.length < state.items.length,
      failedCount,
      fetchedAt: state.fetchedAt,
    }
    return result
  }

  async searchForTool(args) {
    const result = await this.search(args)
    return formatSearchResults(result)
  }

  async read({
    conversation,
    id,
    includeThinking = false,
    start = 1,
    count = 12,
    maxChars,
    full = false,
    force = false,
  } = {}) {
    const state = await this.#listState({ force })
    const session = this.#resolveRef(conversation ?? id, state.items)
    const history = await this.#history(session.id, { force })
    const totalMessages = history.messages.length
    const url = conversationUrl(session.id)
    const meta = { ...session, url }
    if (full) {
      const totalChars = countTotalChars(history.messages)
      if (totalChars > this.config.maxHistoryChars) {
        throw new ViewerError(
          'CONVERSATION_TOO_LONG',
          `这个对话共有 ${totalChars.toLocaleString()} 字符，超过当前单次读取上限 ${this.config.maxHistoryChars.toLocaleString()}。可提高 maxHistoryChars，或分部阅读与导出。`,
          { totalMessages, totalChars, limit: this.config.maxHistoryChars },
        )
      }
      const formatted = formatConversationMarkdown(meta, history.messages, {
        includeThinking: true,
        startIndex: 1,
        totalMessages,
        maxChars: Math.max(100000, totalChars * 2 + 4096),
      })
      return {
        conversation: meta,
        messages: history.messages,
        markdown: formatted.markdown,
        totalMessages,
        shownStart: 1,
        shownEnd: totalMessages,
        nextStart: null,
        truncatedByChars: false,
        includeThinking: true,
        fetchedAt: history.fetchedAt,
      }
    }
    const safeStart = clampInt(start, 1, 1, Math.max(1, totalMessages))
    if (totalMessages > 0 && safeStart > totalMessages) {
      throw new ViewerError('VALIDATION', `start=${safeStart} 超出消息总数 ${totalMessages}。`, { totalMessages })
    }
    const safeCount = clampInt(count, 12, 1, 80)
    const safeMaxChars = clampInt(maxChars, this.config.maxToolChars, 1000, this.config.maxToolChars)
    const slice = history.messages.slice(safeStart - 1, safeStart - 1 + safeCount)
    const formatted = formatConversationMarkdown(meta, slice, {
      includeThinking,
      startIndex: safeStart,
      totalMessages,
      maxChars: safeMaxChars,
    })
    return {
      conversation: meta,
      messages: slice,
      markdown: formatted.markdown,
      totalMessages,
      shownStart: formatted.shownStart,
      shownEnd: formatted.shownEnd,
      nextStart: formatted.nextStart,
      truncatedByChars: formatted.truncatedByChars,
      includeThinking,
      fetchedAt: history.fetchedAt,
      note: totalMessages === 0 ? '这个会话在网页端没有可读取的消息。' : undefined,
    }
  }

  async brief({
    conversation,
    id,
    maxPoints,
    maxTurns,
    includeActionItems,
    force = false,
  } = {}) {
    const prefs = await this.#loadPreferences()
    const state = await this.#listState({ force })
    const session = this.#resolveRef(conversation ?? id, state.items)
    const history = await this.#history(session.id, { force })
    const meta = { ...session, url: conversationUrl(session.id) }
    const options = {
      maxPoints: clampInt(maxPoints ?? prefs?.briefPoints, 6, 3, 12),
      maxTurns: clampInt(maxTurns ?? prefs?.briefTurns, Math.min(6, this.config.briefMaxTurns), 1, 12),
      includeActionItems: includeActionItems ?? prefs?.includeActionItems ?? true,
      now: this.now(),
    }
    const brief = buildBrief(meta, history.messages, options)
    const markdown = briefToMarkdown(brief)
    return {
      conversation: meta,
      brief,
      markdown,
      fetchedAt: history.fetchedAt,
      totalMessages: history.messages.length,
    }
  }

  async setToken(raw) {
    const token = normalizeToken(raw)
    try {
      await this.client.validateToken(token)
    } catch (error) {
      this.#recordError(error)
      throw error
    }
    await this.tokenStore.set(token)
    this.clearCache()
    this.lastError = null
    this.lastValidatedAt = this.now()
    return await this.status()
  }

  async clearToken() {
    await this.tokenStore.clear()
    this.clearCache()
    this.lastError = null
    this.lastValidatedAt = null
    return await this.status()
  }

  #requireLibrary() {
    if (!this.library) throw new ViewerError('INTERNAL', '分类存储不可用。')
    return this.library
  }

  async libraryState() {
    return await this.#requireLibrary().getState()
  }

  async assignCategory({ conversationId, categoryPath = null, createCategory = false } = {}) {
    return await this.#requireLibrary().classify(conversationId, categoryPath, { create: createCategory === true })
  }

  async setPin({ conversationId, pinned = false, session = null } = {}) {
    const state = await this.#requireLibrary().setPin(conversationId, pinned === true, session)
    // Cached directory order may now be stale for tools; the next list call
    // merges the saved snapshot and pinned-first order again.
    this.cache.sessions = null
    return state
  }

  async createCategory({ path } = {}) {
    return await this.#requireLibrary().createCategory(path)
  }

  async renameCategory({ path, newPath } = {}) {
    return await this.#requireLibrary().renameCategory(path, newPath)
  }

  async deleteCategory({ path } = {}) {
    return await this.#requireLibrary().deleteCategory(path)
  }

  /** Read-only face for other DSH plugins; token mutation is not exposed here. */
  publicApi() {
    return {
      status: () => this.status(),
      listConversations: (options) => this.list(options),
      searchConversations: (options) => this.search(options),
      readConversation: (options) => this.read(options),
      briefConversation: (options) => this.brief(options),
      libraryState: () => this.libraryState(),
    }
  }
}
