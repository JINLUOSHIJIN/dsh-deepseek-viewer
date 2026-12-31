/**
 * Minimal read-only client for the chat.deepseek.com web API.
 *
 * Facts verified against the live endpoint and the community
 * `deepseek-web-import` implementation on 2026-12-23:
 *  - `GET /api/v0/chat_session/fetch_page?count=N` returns at most 100 recent
 *    sessions. The response may carry `has_more`, but as of this writing no
 *    usable cursor is returned; the client only follows a cursor when one is
 *    actually present.
 *  - `GET /api/v0/chat/history_messages?chat_session_id=...` returns messages
 *    whose text lives in `fragments` (`REQUEST` / `RESPONSE` / `THINK`), not in
 *    a top-level `content` field. Roles are upper-case (`USER`, `ASSISTANT`).
 *  - Application failures are HTTP 200 with `code: 40003` /
 *    `msg: "INVALID_TOKEN"`; HTTP status alone is not enough to detect an
 *    expired token.
 */
import { randomBytes } from 'node:crypto'
import http from 'node:http'
import https from 'node:https'
import { ViewerError, redactSecrets } from './errors.js'

const SESSION_PATH = '/api/v0/chat_session/fetch_page'
const HISTORY_PATH = '/api/v0/chat/history_messages'
const MAX_FOLLOWED_PAGES = 5

function extractArray(biz, keys) {
  for (const key of keys) {
    if (Array.isArray(biz?.[key])) return biz[key]
  }
  return null
}

function numeric(value) {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : null
}

/** A short, safe upstream message for diagnostics; never includes headers/tokens. */
function safeApiMessage(value) {
  return redactSecrets(String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim(), []).slice(0, 120)
}

export class DeepSeekWebClient {
  constructor({ baseUrl, timeoutMs, maxResponseBytes }) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
    this.origin = new URL(this.baseUrl).origin
    this.timeoutMs = timeoutMs
    this.maxResponseBytes = maxResponseBytes
    this.deviceId = `dswi-${randomBytes(8).toString('hex')}`
  }

  #headers(token) {
    const headers = {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 dsh-deepseek-viewer/1.0',
      Origin: this.origin,
      Referer: `${this.origin}/`,
      'x-app-version': '20240105.0',
      'x-client-locale': 'zh_CN',
      'x-client-platform': 'web',
      'x-client-version': '1.0.0-alpine',
      'x-device-id': this.deviceId,
      'x-os': 'web',
      'x-requested-with': 'XMLHttpRequest',
    }
    if (typeof token === 'string' && token !== '') headers.Authorization = `Bearer ${token}`
    return headers
  }

  #url(path, query = {}) {
    const url = new URL(`${this.baseUrl}${path}`)
    if (url.origin !== this.origin) throw new ViewerError('VALIDATION', 'Configured baseUrl must be a single origin.')
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
    }
    return url
  }

  /**
   * @param {string} token
   * @param {string} path
   * @param {Record<string, string|number|undefined|null>} query
   * @param {AbortSignal} [signal]
   */
  async #request(token, path, query, signal) {
    if (signal?.aborted) throw new ViewerError('TIMEOUT', '请求已取消。')
    const url = this.#url(path, query)
    const transport = url.protocol === 'https:' ? https : http
    return await new Promise((resolve, reject) => {
      let settled = false
      const finish = (callback, value) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener?.('abort', onAbort)
        callback(value)
      }
      const req = transport.request(url, {
        method: 'GET',
        headers: this.#headers(token),
      }, (res) => {
        const status = res.statusCode ?? 0
        if (status === 401 || status === 403) {
          res.resume()
          finish(reject, new ViewerError('TOKEN_INVALID', 'DeepSeek 网页令牌无效或已过期。请在「DeepSeek 对话」设置中更新 userToken。', { httpStatus: status }))
          return
        }
        if (status === 429) {
          res.resume()
          finish(reject, new ViewerError('RATE_LIMITED', 'DeepSeek 网页端请求过于频繁，请稍后再试。', { httpStatus: status }))
          return
        }
        if (status < 200 || status >= 300) {
          res.resume()
          finish(reject, new ViewerError('UPSTREAM', `DeepSeek 网页端返回 HTTP ${status}，请稍后重试。`, { httpStatus: status }))
          return
        }
        const chunks = []
        let bytes = 0
        let overflow = false
        res.on('data', (chunk) => {
          if (settled) return
          const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
          bytes += buffer.length
          if (bytes > this.maxResponseBytes) {
            overflow = true
            res.destroy()
            finish(reject, new ViewerError('RESPONSE_TOO_LARGE', 'DeepSeek 返回的数据超过插件允许的上限。可提高 maxResponseBytes 或缩小读取范围。', { bytes }))
            return
          }
          chunks.push(buffer)
        })
        res.on('end', () => {
          if (settled || overflow) return
          const text = Buffer.concat(chunks).toString('utf8')
          let json
          try {
            json = JSON.parse(text)
          } catch {
            finish(reject, new ViewerError('BAD_RESPONSE', 'DeepSeek 返回了非 JSON 响应，网页接口可能已变更；请稍后重试或查看插件诊断。'))
            return
          }
          try {
            finish(resolve, this.#unwrap(json))
          } catch (error) {
            finish(reject, error)
          }
        })
        res.on('error', (error) => {
          if (settled) return
          finish(reject, new ViewerError('NETWORK', '读取 DeepSeek 响应时连接中断，请重试。', { reason: error?.code ?? 'stream-error' }))
        })
      })
      const timer = setTimeout(() => {
        req.destroy()
        finish(reject, new ViewerError('TIMEOUT', `连接 DeepSeek 超时（${Math.round(this.timeoutMs / 1000)} 秒）。请检查网络后重试。`))
      }, this.timeoutMs)
      const onAbort = () => {
        req.destroy()
        finish(reject, new ViewerError('TIMEOUT', '请求已取消。'))
      }
      signal?.addEventListener?.('abort', onAbort, { once: true })
      req.on('error', (error) => {
        if (settled) return
        const reason = error?.code ?? 'network-error'
        finish(reject, new ViewerError('NETWORK', '无法连接 DeepSeek 网页端。请检查网络、代理或防火墙后重试。', { reason }))
      })
      req.end()
    })
  }

  /** Check both envelope levels before handing `biz_data` to a normalizer. */
  #unwrap(json) {
    if (json === null || typeof json !== 'object' || Array.isArray(json)) {
      throw new ViewerError('BAD_RESPONSE', 'DeepSeek 返回的数据结构无法识别，网页接口可能已变更。')
    }
    const topCode = numeric(json.code)
    if (topCode !== null && topCode !== 0) {
      if (topCode === 40003 || /INVALID_TOKEN/i.test(String(json.msg ?? ''))) {
        throw new ViewerError('TOKEN_INVALID', 'DeepSeek 网页令牌无效或已过期。请在「DeepSeek 对话」设置中更新 userToken。', { apiCode: topCode })
      }
      const upstreamMessage = safeApiMessage(json.msg)
      throw new ViewerError(
        'API_ERROR',
        `DeepSeek 网页端返回业务错误（代码 ${topCode}${upstreamMessage ? `：${upstreamMessage}` : ''}）。请稍后重试；若持续失败，请把该代码告诉维护者。`,
        { apiCode: topCode, ...(upstreamMessage ? { apiMessage: upstreamMessage } : {}) },
      )
    }
    const data = json.data !== null && typeof json.data === 'object' ? json.data : json
    const bizCode = numeric(data?.biz_code)
    if (bizCode !== null && bizCode !== 0) {
      if (bizCode === 40003) {
        throw new ViewerError('TOKEN_INVALID', 'DeepSeek 网页令牌无效或已过期。请在「DeepSeek 对话」设置中更新 userToken。', { apiCode: bizCode })
      }
      const upstreamMessage = safeApiMessage(data.biz_msg)
      throw new ViewerError(
        'API_ERROR',
        `DeepSeek 网页端返回业务错误（代码 ${bizCode}${upstreamMessage ? `：${upstreamMessage}` : ''}）。请稍后重试；若持续失败，请把该代码告诉维护者。`,
        { apiCode: bizCode, ...(upstreamMessage ? { apiMessage: upstreamMessage } : {}) },
      )
    }
    const biz = data?.biz_data !== null && typeof data?.biz_data === 'object' ? data.biz_data : data
    if (biz === null || typeof biz !== 'object' || Array.isArray(biz)) {
      throw new ViewerError('BAD_RESPONSE', 'DeepSeek 返回的数据结构无法识别，网页接口可能已变更。')
    }
    return biz
  }

  /**
   * Validate a token by asking the live API for one session. This both checks
   * HTTP reachability and the HTTP-200 application error code.
   */
  async validateToken(token, { signal } = {}) {
    // IMPORTANT: the live web API rejects count=1 with biz_code=1 "illegal count"
    // (verified 2026-12-23). count=2..100 are accepted; use 20 so validation is
    // cheap and not tied to the user's configured pageSize.
    const biz = await this.#request(token, SESSION_PATH, { count: 20 }, signal)
    if (extractArray(biz, ['chat_sessions', 'sessions', 'chat_session_list', 'list']) === null) {
      throw new ViewerError('BAD_RESPONSE', 'DeepSeek 会话列表的返回结构无法识别，网页接口可能已变更。')
    }
    return true
  }

  /**
   * Fetch the recent conversation directory. The first page is always requested
   * with the configured count; later pages only exist when the server actually
   * supplies a cursor.
   */
  async listConversations(token, { pageSize, maxConversations, signal } = {}) {
    const all = []
    const seen = new Set()
    let cursor
    let hasMore = false
    let pages = 0
    for (let page = 0; page < MAX_FOLLOWED_PAGES; page += 1) {
      const query = { count: pageSize }
      if (cursor !== undefined) query.cursor = cursor
      const biz = await this.#request(token, SESSION_PATH, query, signal)
      const rows = extractArray(biz, ['chat_sessions', 'sessions', 'chat_session_list', 'list'])
      if (rows === null) throw new ViewerError('BAD_RESPONSE', 'DeepSeek 会话列表的返回结构无法识别，网页接口可能已变更。')
      pages += 1
      for (const row of rows) {
        if (row === null || typeof row !== 'object') continue
        const id = row.id ?? row.chat_session_id ?? row.session_id
        if (id === undefined || id === null) continue
        const key = String(id)
        if (seen.has(key)) continue
        seen.add(key)
        all.push(row)
        if (all.length >= maxConversations) break
      }
      if (all.length >= maxConversations) {
        hasMore = biz.has_more === true
        break
      }
      const next = biz.next_cursor ?? biz.cursor
      const nextCursor = typeof next === 'string' || typeof next === 'number' ? String(next) : ''
      hasMore = biz.has_more === true
      if (!hasMore || nextCursor === '' || nextCursor === cursor) break
      cursor = nextCursor
    }
    return { rows: all, hasMore, pages }
  }

  /** Fetch all raw messages in the session's returned branch. */
  async getHistory(token, sessionId, { signal } = {}) {
    const biz = await this.#request(token, HISTORY_PATH, { chat_session_id: sessionId }, signal)
    const rows = extractArray(biz, ['chat_messages', 'messages', 'chat_message_list', 'history', 'message_list'])
    if (rows === null) throw new ViewerError('BAD_RESPONSE', 'DeepSeek 消息历史的返回结构无法识别，网页接口可能已变更。')
    const current = biz.current_message_id ?? biz.currentMessageId ?? null
    return { rows, currentMessageId: current === null || current === undefined ? null : String(current) }
  }
}

export const DEEPSEEK_ENDPOINTS = Object.freeze({ SESSION_PATH, HISTORY_PATH })
