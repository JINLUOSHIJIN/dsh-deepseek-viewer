/**
 * Stable, secret-free errors shared by the Host routes and the agent tools.
 * Upstream payloads are never copied into an error: a DeepSeek response can
 * contain private conversation text, and a credential-store error can contain
 * the value it refused.
 */

const STATUS_BY_CODE = Object.freeze({
  VALIDATION: 400,
  TOKEN_INVALID: 401,
  NOT_CONFIGURED: 409,
  AMBIGUOUS: 409,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  TIMEOUT: 504,
  NETWORK: 502,
  UPSTREAM: 502,
  BAD_RESPONSE: 502,
  API_ERROR: 502,
  RESPONSE_TOO_LARGE: 413,
  CONVERSATION_TOO_LONG: 413,
  CREDENTIALS_UNAVAILABLE: 503,
  CREDENTIALS_WRITE_FAILED: 500,
  PREFERENCES_WRITE_FAILED: 500,
  LIBRARY_WRITE_FAILED: 500,
  INTERNAL: 500,
})

export class ViewerError extends Error {
  /**
   * @param {keyof typeof STATUS_BY_CODE | string} code
   * @param {string} message user-facing, safe to show in the UI and to a model
   * @param {Record<string, unknown>} [details] bounded non-secret diagnostics
   */
  constructor(code, message, details) {
    super(message)
    this.name = 'ViewerError'
    this.code = code
    this.status = STATUS_BY_CODE[code] ?? 500
    this.details = details
  }
}

/** Remove known secrets and anything shaped like a bearer token. */
export function redactSecrets(value, secrets = []) {
  let text = String(value ?? '')
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length >= 8) {
      text = text.split(secret).join('[redacted]')
    }
  }
  return text
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[redacted]')
    .replace(/("(?:token|value|authorization)"\s*:\s*")[^"]{8,}(")/gi, '$1[redacted]$2')
}

/** Short text safe for a log line. */
export function safeLogText(error, secrets = [], limit = 300) {
  const raw = error instanceof Error ? error.message : String(error ?? '')
  const cleaned = redactSecrets(raw, secrets).replace(/\s+/g, ' ').trim()
  return cleaned.length > limit ? `${cleaned.slice(0, limit)}…` : cleaned
}

/** Public body for an unexpected failure. */
export function publicError(error) {
  if (error instanceof ViewerError) {
    return {
      status: error.status,
      body: {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      },
    }
  }
  return {
    status: 500,
    body: {
      ok: false,
      error: {
        code: 'INTERNAL',
        message: '插件内部出错，请稍后重试；若持续失败，请查看 DSH 日志。',
      },
    },
  }
}
