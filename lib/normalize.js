/** Pure normalization from the DeepSeek web payload to the plugin's stable shape. */

const REQUEST_FRAGMENTS = new Set(['REQUEST'])
const ANSWER_FRAGMENTS = new Set(['RESPONSE'])
const THINK_FRAGMENTS = new Set(['THINK'])
const SEARCH_FRAGMENTS = new Set(['TOOL_SEARCH', 'TOOL_OPEN'])
const MIN_STAMP_MS = 1000000000000
const MAX_STAMP_AHEAD_MS = 86400000

export function cleanText(value) {
  return String(value ?? '')
    .replace(/\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)?/gu, '')
    .replace(/(?:\u001B\[|\u009B)[0-?]*[ -/]*[@-~]/gu, '')
    .replace(/\u001B[@-_]/gu, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/gu, '')
    .replace(/[\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/gu, '')
}

export function cleanTitle(value, maxLength = 200) {
  const title = cleanText(value).replace(/\s+/gu, ' ').trim()
  if (title.length <= maxLength) return title
  return `${title.slice(0, maxLength - 1).trimEnd()}…`
}

function legacyText(content) {
  if (content === null || content === undefined) return ''
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content.map((block) => {
      if (typeof block === 'string') return block
      if (block && typeof block.text === 'string') return block.text
      if (block && typeof block.content === 'string') return block.content
      return ''
    }).join('\n')
  }
  if (typeof content === 'object') {
    if (typeof content.text === 'string') return content.text
    if (typeof content.content === 'string') return content.content
  }
  return ''
}

export function fragmentText(fragments, wanted) {
  if (!Array.isArray(fragments)) return ''
  return fragments
    .filter((fragment) => fragment && wanted.has(String(fragment.type ?? '').toUpperCase()))
    .map((fragment) => (typeof fragment.content === 'string' ? fragment.content : legacyText(fragment.content)).trim())
    .filter((text) => text !== '')
    .join('\n\n')
}

export function toMillis(value) {
  if (value === null || value === undefined || value === '') return null
  let number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number) || number <= 0) return null
  // `inserted_at` / `updated_at` are Unix seconds. Already-millisecond values
  // are accepted defensively without multiplying them into the year 55000.
  const millis = number >= MIN_STAMP_MS ? number : number * 1000
  if (!Number.isFinite(millis) || millis < MIN_STAMP_MS || millis > Date.now() + MAX_STAMP_AHEAD_MS) return null
  return Math.round(millis)
}

export function normalizeSession(raw, index = 0) {
  const id = String(raw?.id ?? raw?.chat_session_id ?? raw?.session_id ?? '').trim()
  const title = cleanTitle(raw?.title ?? raw?.name ?? '') || '未命名对话'
  const updatedAt = toMillis(raw?.updated_at ?? raw?.updatedAt ?? raw?.inserted_at ?? raw?.created_at)
    ?? toMillis(raw?.inserted_at)
    ?? 0
  const createdAt = toMillis(raw?.inserted_at ?? raw?.created_at) ?? updatedAt
  return {
    id: id || `unknown-${index}`,
    title,
    createdAt,
    updatedAt,
    pinned: raw?.pinned === true,
    upstreamPinned: raw?.pinned === true,
  }
}

export function normalizeMessage(raw, index = 0) {
  const role = String(raw?.role ?? '').trim().toLowerCase()
  const fragments = Array.isArray(raw?.fragments) ? raw.fragments : []
  let text = ''
  let thinking = ''
  if (role === 'user') {
    text = fragmentText(fragments, REQUEST_FRAGMENTS) || legacyText(raw?.content)
  } else if (role === 'assistant') {
    thinking = fragmentText(fragments, THINK_FRAGMENTS)
    text = fragmentText(fragments, ANSWER_FRAGMENTS) || legacyText(raw?.content)
  } else {
    text = fragmentText(fragments, ANSWER_FRAGMENTS) || legacyText(raw?.content)
  }
  const status = String(raw?.status ?? '').trim().toUpperCase()
  const searchNotes = fragments
    .filter((fragment) => fragment && SEARCH_FRAGMENTS.has(String(fragment.type ?? '').toUpperCase()))
    .map((fragment) => (typeof fragment.content === 'string' ? fragment.content.trim() : ''))
    .filter((value) => value !== '')
  const messageId = raw?.message_id ?? raw?.id
  return {
    id: messageId === undefined || messageId === null ? `message-${index + 1}` : String(messageId),
    role: role === 'user' || role === 'assistant' ? role : 'assistant',
    rawRole: role || 'unknown',
    text: cleanText(text).trim(),
    thinking: cleanText(thinking).trim(),
    createdAt: toMillis(raw?.inserted_at ?? raw?.created_at),
    status,
    incomplete: status !== '' && status !== 'FINISHED',
    parentId: raw?.parent_id === undefined || raw?.parent_id === null ? null : String(raw.parent_id),
    searchNotes,
  }
}

/**
 * Some API variants include sibling branches and point at the selected leaf
 * with `current_message_id`. When that pointer resolves inside the returned
 * rows, walk parent links to recover the active branch. Otherwise preserve the
 * server's returned order, which is already the active chain on the live API.
 */
export function selectActiveBranch(messages, currentMessageId) {
  if (currentMessageId === null || currentMessageId === undefined || currentMessageId === '') return messages
  const byId = new Map()
  for (const message of messages) byId.set(String(message.id), message)
  let cursor = byId.get(String(currentMessageId))
  if (cursor === undefined) return messages
  const chain = []
  const visited = new Set()
  while (cursor !== undefined && !visited.has(String(cursor.id))) {
    visited.add(String(cursor.id))
    chain.push(cursor)
    if (cursor.parentId === null || cursor.parentId === undefined) break
    cursor = byId.get(String(cursor.parentId))
  }
  return chain.reverse()
}

export function normalizeHistory(rows, currentMessageId = null) {
  const messages = (Array.isArray(rows) ? rows : [])
    .filter((row) => row !== null && typeof row === 'object')
    .map((row, index) => normalizeMessage(row, index))
  return selectActiveBranch(messages, currentMessageId)
}

export function countMessageChars(message) {
  return (message.text?.length ?? 0) + (message.thinking?.length ?? 0)
}

export function countTotalChars(messages) {
  return messages.reduce((total, message) => total + countMessageChars(message), 0)
}
