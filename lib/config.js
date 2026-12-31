/** Effective Host configuration and safe normalization of the bundle's config row. */

export const DEFAULT_CONFIG = Object.freeze({
  credentialRef: 'DEEPSEEK_WEB_TOKEN',
  allowAnonymous: true,
  baseUrl: 'https://chat.deepseek.com',
  pageSize: 100,
  maxConversations: 100,
  requestTimeoutMs: 20000,
  cacheTtlMs: 60000,
  maxCacheEntries: 40,
  maxResponseBytes: 24 * 1024 * 1024,
  maxHistoryChars: 1200000,
  maxToolChars: 12000,
  briefMaxTurns: 8,
})

export const CHAT_URL_PREFIX = 'https://chat.deepseek.com/a/chat/s/'

function integer(value, fallback, min, max) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function normalizeBaseUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return DEFAULT_CONFIG.baseUrl
  let url
  try {
    url = new URL(value.trim())
  } catch {
    return DEFAULT_CONFIG.baseUrl
  }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) {
    return DEFAULT_CONFIG.baseUrl
  }
  // The Host only talks to the configured origin. A path, query, fragment or
  // non-default port in configuration would silently widen where the token can
  // be sent, so the effective base is always an origin.
  return url.origin
}

/**
 * Resolve the effective configuration. Invalid tunables fall back to safe
 * defaults instead of preventing DSH from starting; the status route reports
 * the effective values so a user can spot a typo.
 */
export function resolveConfig(raw) {
  const source = raw !== null && typeof raw === 'object' ? raw : {}
  const credentialRef = typeof source.credentialRef === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(source.credentialRef.trim())
    ? source.credentialRef.trim()
    : DEFAULT_CONFIG.credentialRef
  return Object.freeze({
    credentialRef,
    allowAnonymous: source.allowAnonymous !== false,
    baseUrl: normalizeBaseUrl(source.baseUrl),
    // count=1 is rejected by the live API with biz_code=1 "illegal count";
    // 2..100 are valid, so never allow an invalid page size to be configured.
    pageSize: integer(source.pageSize, DEFAULT_CONFIG.pageSize, 2, 100),
    maxConversations: integer(source.maxConversations, DEFAULT_CONFIG.maxConversations, 1, 100),
    requestTimeoutMs: integer(source.requestTimeoutMs, DEFAULT_CONFIG.requestTimeoutMs, 1000, 120000),
    cacheTtlMs: integer(source.cacheTtlMs, DEFAULT_CONFIG.cacheTtlMs, 0, 3600000),
    maxCacheEntries: integer(source.maxCacheEntries, DEFAULT_CONFIG.maxCacheEntries, 1, 100),
    maxResponseBytes: integer(source.maxResponseBytes, DEFAULT_CONFIG.maxResponseBytes, 262144, 64 * 1024 * 1024),
    maxHistoryChars: integer(source.maxHistoryChars, DEFAULT_CONFIG.maxHistoryChars, 20000, 4 * 1024 * 1024),
    maxToolChars: integer(source.maxToolChars, DEFAULT_CONFIG.maxToolChars, 2000, 50000),
    briefMaxTurns: integer(source.briefMaxTurns, DEFAULT_CONFIG.briefMaxTurns, 1, 20),
  })
}
