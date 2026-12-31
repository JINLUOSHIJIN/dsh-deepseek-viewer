import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { ViewerError } from './errors.js'
import { cleanText, cleanTitle } from './normalize.js'

const MAX_CATEGORIES = 200
const MAX_PATH_LENGTH = 120
const MAX_SEGMENTS = 4
const MAX_SEGMENT_LENGTH = 40
const ID_PATTERN = /^[A-Za-z0-9_-]{1,160}$/
const RESERVED_TOP = new Set(['置顶', '未分类', '全部会话', 'pinned', 'unfiled', 'all'])

function emptyState() {
  return { version: 1, categories: [], assignments: {}, pins: {}, pinnedSessions: {} }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function numericTime(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : 0
}

/**
 * Normalize a user-entered hierarchical category path. `/` separates levels;
 * full-width `／` and backslash are accepted as separators for convenience.
 * The reserved names are virtual groups owned by the list view.
 */
export function normalizeCategoryPath(input) {
  if (typeof input !== 'string') throw new ViewerError('VALIDATION', '分类名称必须是文字。')
  const cleaned = cleanText(input).replace(/[／\\]/g, '/')
  const segments = cleaned.split('/').map((segment) => segment.replace(/\s+/g, ' ').trim()).filter((segment) => segment !== '')
  if (segments.length === 0) throw new ViewerError('VALIDATION', '请输入分类名称，例如「工作/DSH」。')
  if (segments.length > MAX_SEGMENTS) throw new ViewerError('VALIDATION', `分类最多支持 ${MAX_SEGMENTS} 级，请缩短路径。`)
  for (const segment of segments) {
    if (segment === '.' || segment === '..') throw new ViewerError('VALIDATION', '分类名不能是 . 或 ..。')
    if (segment.length > MAX_SEGMENT_LENGTH) throw new ViewerError('VALIDATION', `单级分类名最多 ${MAX_SEGMENT_LENGTH} 个字符。`)
  }
  const first = segments[0].toLowerCase()
  if (RESERVED_TOP.has(segments[0]) || RESERVED_TOP.has(first)) {
    throw new ViewerError('VALIDATION', '「置顶 / 未分类 / 全部会话」是系统分组，请换一个分类名。')
  }
  const path = segments.join('/')
  if (path.length > MAX_PATH_LENGTH) throw new ViewerError('VALIDATION', `分类路径最多 ${MAX_PATH_LENGTH} 个字符。`)
  return path
}

function normalizeId(id) {
  const value = typeof id === 'string' ? id.trim() : ''
  if (!ID_PATTERN.test(value)) throw new ViewerError('VALIDATION', '会话 id 格式不正确。')
  return value
}

function withParents(categories, path) {
  const segments = path.split('/')
  let added = false
  for (let depth = 1; depth <= segments.length; depth += 1) {
    const parent = segments.slice(0, depth).join('/')
    if (!categories.includes(parent)) {
      if (categories.length >= MAX_CATEGORIES) throw new ViewerError('VALIDATION', `分类数量最多 ${MAX_CATEGORIES} 个。`)
      categories.push(parent)
      added = true
    }
  }
  return added
}

/** After moving/deleting a subtree, drop ancestors that no longer hold anything. */
function pruneEmptyAncestors(state, path) {
  const segments = path.split('/')
  for (let depth = segments.length - 1; depth >= 1; depth -= 1) {
    const ancestor = segments.slice(0, depth).join('/')
    if (!state.categories.includes(ancestor)) continue
    const hasChild = state.categories.some((candidate) => candidate.startsWith(`${ancestor}/`))
    const hasOwnAssignment = Object.values(state.assignments).includes(ancestor)
    if (hasChild || hasOwnAssignment) break
    state.categories = state.categories.filter((candidate) => candidate !== ancestor)
  }
}

function sanitizeState(raw) {
  const state = emptyState()
  const source = raw !== null && typeof raw === 'object' ? raw : {}
  const rawCategories = Array.isArray(source.categories) ? source.categories : []
  for (const candidate of rawCategories) {
    try {
      const path = normalizeCategoryPath(candidate)
      if (state.categories.length >= MAX_CATEGORIES) break
      withParents(state.categories, path)
    } catch { /* ignore malformed saved category */ }
  }
  const known = new Set(state.categories)
  if (source.assignments !== null && typeof source.assignments === 'object' && !Array.isArray(source.assignments)) {
    for (const [id, path] of Object.entries(source.assignments)) {
      if (!ID_PATTERN.test(id) || typeof path !== 'string') continue
      let normalized
      try { normalized = normalizeCategoryPath(path) } catch { continue }
      if (known.has(normalized)) state.assignments[id] = normalized
    }
  }
  if (source.pins !== null && typeof source.pins === 'object' && !Array.isArray(source.pins)) {
    for (const [id, value] of Object.entries(source.pins)) {
      if (!ID_PATTERN.test(id)) continue
      if (value === true) state.pins[id] = true
      else if (value === false) state.pins[id] = false
    }
  }
  if (source.pinnedSessions !== null && typeof source.pinnedSessions === 'object' && !Array.isArray(source.pinnedSessions)) {
    for (const [id, snapshot] of Object.entries(source.pinnedSessions)) {
      if (!ID_PATTERN.test(id) || state.pins[id] !== true) continue
      if (snapshot === null || typeof snapshot !== 'object') continue
      state.pinnedSessions[id] = {
        title: cleanTitle(snapshot.title ?? '') || '未命名对话',
        updatedAt: numericTime(snapshot.updatedAt),
        upstreamPinned: snapshot.upstreamPinned === true,
      }
    }
  }
  // A pin without a snapshot cannot be shown safely; downgrade it to explicit
  // false instead of pointing at missing data.
  for (const id of Object.keys(state.pins)) {
    if (state.pins[id] === true && state.pinnedSessions[id] === undefined) state.pins[id] = false
  }
  return state
}

export function defaultLibraryDir(env = process.env) {
  const home = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== '' ? env.DSH_HOME.trim() : join(homedir(), '.dsh')
  return join(home, 'data', 'deepseek-viewer')
}

function sortByPriority(left, right) {
  if (left.pinned !== right.pinned) return left.pinned === true ? -1 : 1
  return (right.updatedAt || 0) - (left.updatedAt || 0)
}

/**
 * Durable local "library" data owned by the user: hierarchical categories,
 * assignments, pin overrides and small title/time snapshots for pinned chats.
 * It stores NO message content and NO token. It lives under DSH's `data`
 * category rather than `cache`, because classifications are user work.
 */
export class LibraryStore {
  constructor(ctx, options = {}) {
    const runtimeDir = ctx?.get?.('homePaths')?.dataDir
    this.dir = options.dir ?? (typeof runtimeDir === 'string' && runtimeDir !== '' ? join(runtimeDir, 'deepseek-viewer') : defaultLibraryDir())
    this.file = join(this.dir, 'library.json')
    this.state = emptyState()
    this.loaded = false
    this.writeQueue = Promise.resolve()
    this.lastError = null
  }

  async load() {
    if (this.loaded) return
    this.loaded = true
    try {
      this.state = sanitizeState(JSON.parse(await readFile(this.file, 'utf8')))
    } catch (error) {
      if (error?.code !== 'ENOENT') this.lastError = 'library-unreadable'
      this.state = emptyState()
    }
  }

  getState() {
    return clone(this.state)
  }

  async #persist() {
    await mkdir(dirname(this.file), { recursive: true })
    const text = JSON.stringify(this.state, null, 2)
    const run = this.writeQueue.then(async () => {
      const temp = `${this.file}.${process.pid}.${Date.now()}.tmp`
      await writeFile(temp, text, 'utf8')
      await rename(temp, this.file)
    })
    this.writeQueue = run.catch(() => {})
    await run
  }

  async #save() {
    try {
      await this.#persist()
      this.lastError = null
    } catch {
      this.lastError = 'library-write-failed'
      throw new ViewerError('LIBRARY_WRITE_FAILED', '无法保存分类/置顶到 DSH 数据目录，请检查 `$DSH_HOME/data/deepseek-viewer` 的写入权限。')
    }
  }

  /**
   * Merge the current upstream directory with local pin state.
   * Upstream pinned chats are captured once (saved even if upstream later stops
   * returning the field), explicit false overrides are respected, and saved
   * pinned snapshots missing from the latest page are still listed and read.
   */
  async applyUpstreamSessions(upstreamSessions) {
    await this.load()
    const state = this.state
    let changed = false
    const upstreamById = new Map()
    for (const session of upstreamSessions) {
      if (session === null || typeof session !== 'object' || !ID_PATTERN.test(String(session.id ?? ''))) continue
      upstreamById.set(String(session.id), session)
      if (session.upstreamPinned === true) {
        const id = String(session.id)
        if (state.pins[id] === undefined) {
          state.pins[id] = true
          changed = true
        }
        if (state.pins[id] === true) {
          const snapshot = {
            title: cleanTitle(session.title ?? '') || '未命名对话',
            updatedAt: numericTime(session.updatedAt),
            upstreamPinned: true,
          }
          const previous = state.pinnedSessions[id]
          if (previous === undefined || previous.title !== snapshot.title || previous.updatedAt !== snapshot.updatedAt || previous.upstreamPinned !== true) {
            state.pinnedSessions[id] = snapshot
            changed = true
          }
        }
      }
    }
    for (const id of Object.keys(state.pins)) {
      if (state.pins[id] !== true) {
        if (state.pinnedSessions[id] !== undefined) {
          delete state.pinnedSessions[id]
          changed = true
        }
        continue
      }
      if (state.pinnedSessions[id] === undefined) {
        // A snapshot can arrive through the next upstream page; until then do
        // not invent a title. Drop an orphan pin from display state.
        state.pins[id] = false
        changed = true
      }
    }
    const merged = new Map()
    for (const session of upstreamById.values()) {
      const id = String(session.id)
      merged.set(id, {
        ...session,
        pinned: state.pins[id] === true,
        upstreamPinned: session.upstreamPinned === true,
        fromSavedPin: false,
      })
    }
    for (const [id, value] of Object.entries(state.pins)) {
      if (value !== true) continue
      const snapshot = state.pinnedSessions[id]
      if (merged.has(id)) {
        if (merged.get(id).upstreamPinned !== (snapshot.upstreamPinned === true) && snapshot.upstreamPinned === true) merged.get(id).upstreamPinned = true
        continue
      }
      merged.set(id, {
        id,
        title: snapshot.title,
        createdAt: snapshot.updatedAt,
        updatedAt: snapshot.updatedAt,
        pinned: true,
        upstreamPinned: snapshot.upstreamPinned === true,
        fromSavedPin: true,
      })
    }
    if (changed) {
      try { await this.#persist(); this.lastError = null } catch { this.lastError = 'library-write-failed' }
    }
    return [...merged.values()].sort(sortByPriority)
  }

  async setPin(conversationId, pinned, snapshot) {
    await this.load()
    const id = normalizeId(conversationId)
    const state = this.state
    if (pinned === true) {
      const title = cleanTitle(snapshot?.title ?? '') || '未命名对话'
      const previous = state.pinnedSessions[id]
      state.pins[id] = true
      state.pinnedSessions[id] = {
        title,
        updatedAt: numericTime(snapshot?.updatedAt) || previous?.updatedAt || 0,
        upstreamPinned: snapshot?.upstreamPinned === true || previous?.upstreamPinned === true,
      }
    } else {
      state.pins[id] = false
      delete state.pinnedSessions[id]
    }
    await this.#save()
    return this.getState()
  }

  async classify(conversationId, categoryPath, { create = false } = {}) {
    await this.load()
    const id = normalizeId(conversationId)
    const state = this.state
    if (categoryPath === null || categoryPath === undefined || categoryPath === '') {
      delete state.assignments[id]
      await this.#save()
      return this.getState()
    }
    const path = normalizeCategoryPath(categoryPath)
    if (!state.categories.includes(path)) {
      if (!create) throw new ViewerError('NOT_FOUND', `分类「${path}」不存在，请先在分类管理中创建。`)
      withParents(state.categories, path)
    }
    state.assignments[id] = path
    await this.#save()
    return this.getState()
  }

  async createCategory(categoryPath) {
    await this.load()
    const path = normalizeCategoryPath(categoryPath)
    const changed = withParents(this.state.categories, path)
    if (changed) await this.#save()
    return this.getState()
  }

  async renameCategory(categoryPath, newCategoryPath) {
    await this.load()
    const oldPath = normalizeCategoryPath(categoryPath)
    const newPath = normalizeCategoryPath(newCategoryPath)
    const state = this.state
    if (!state.categories.includes(oldPath)) throw new ViewerError('NOT_FOUND', `分类「${oldPath}」不存在。`)
    if (oldPath === newPath) return this.getState()
    if (newPath.startsWith(`${oldPath}/`)) {
      throw new ViewerError('VALIDATION', '不能把分类移动到它自己的子分类下。')
    }
    const subtree = state.categories.filter((path) => path === oldPath || path.startsWith(`${oldPath}/`))
    const subtreeSet = new Set(subtree)
    const mapped = subtree.map((path) => newPath + path.slice(oldPath.length))
    const targetSet = new Set(mapped)
    if (state.categories.some((path) => targetSet.has(path) && !subtreeSet.has(path))) {
      throw new ViewerError('VALIDATION', `目标分类「${newPath}」已存在，请换一个名称。`)
    }
    const nextCategories = []
    for (const path of state.categories) {
      if (path === oldPath) nextCategories.push(newPath)
      else if (path.startsWith(`${oldPath}/`)) nextCategories.push(newPath + path.slice(oldPath.length))
      else nextCategories.push(path)
    }
    state.categories = nextCategories
    withParents(state.categories, newPath)
    for (const [id, path] of Object.entries(state.assignments)) {
      if (path === oldPath) state.assignments[id] = newPath
      else if (path.startsWith(`${oldPath}/`)) state.assignments[id] = newPath + path.slice(oldPath.length)
    }
    pruneEmptyAncestors(state, oldPath)
    await this.#save()
    return this.getState()
  }

  async deleteCategory(categoryPath) {
    await this.load()
    const path = normalizeCategoryPath(categoryPath)
    const state = this.state
    if (!state.categories.includes(path)) throw new ViewerError('NOT_FOUND', `分类「${path}」不存在。`)
    const removed = new Set(state.categories.filter((candidate) => candidate === path || candidate.startsWith(`${path}/`)))
    state.categories = state.categories.filter((candidate) => !removed.has(candidate))
    for (const [id, assigned] of Object.entries(state.assignments)) {
      if (removed.has(assigned)) delete state.assignments[id]
    }
    pruneEmptyAncestors(state, path)
    await this.#save()
    return this.getState()
  }
}
