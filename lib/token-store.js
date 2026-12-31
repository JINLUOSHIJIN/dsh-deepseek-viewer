import { ViewerError } from './errors.js'

/**
 * The web login token is a credential, not configuration. It lives only in the
 * DSH credential service's reference space, so the plugin never writes it to
 * its own files, the browser, the session log, or a tool result.
 */
export class TokenStore {
  constructor(ctx, ref) {
    this.ctx = ctx
    this.ref = ref
  }

  #credentials() {
    const service = this.ctx?.get?.('credentials')
    if (service === undefined || service === null) {
      throw new ViewerError('CREDENTIALS_UNAVAILABLE', 'DSH 凭据服务不可用，无法读取或保存网页令牌。')
    }
    return service
  }

  /** Metadata only — never the value. */
  async describe() {
    try {
      const service = this.ctx?.get?.('credentials')
      if (service === undefined || service === null) {
        return { configured: false, writable: false, source: null, available: false }
      }
      const info = await service.describe(this.ref)
      return {
        configured: info?.configured === true,
        writable: info?.writable === true,
        source: typeof info?.source === 'string' ? info.source : null,
        masked: typeof info?.masked === 'string' ? info.masked : null,
        available: true,
      }
    } catch {
      return { configured: false, writable: false, source: null, available: false }
    }
  }

  async resolve() {
    const service = this.#credentials()
    let hit
    try {
      hit = await service.resolve(this.ref)
    } catch {
      throw new ViewerError('CREDENTIALS_UNAVAILABLE', '读取 DSH 凭据库失败，请检查凭据服务是否正常。')
    }
    if (hit === undefined || hit === null || typeof hit.value !== 'string' || hit.value.trim() === '') {
      throw new ViewerError(
        'NOT_CONFIGURED',
        '尚未连接 DeepSeek 网页账号。请打开侧边栏的「DeepSeek 对话」，按页面指引粘贴 chat.deepseek.com 的 userToken。',
      )
    }
    return hit.value.trim()
  }

  async set(token) {
    const service = this.#credentials()
    try {
      await service.set(this.ref, token)
    } catch {
      // Credential-provider errors can quote the refused value; never forward them.
      throw new ViewerError('CREDENTIALS_WRITE_FAILED', '无法写入 DSH 凭据库。请确认当前配置允许保存凭据后重试。')
    }
  }

  async clear() {
    const service = this.#credentials()
    try {
      await service.unset(this.ref)
    } catch {
      throw new ViewerError('CREDENTIALS_WRITE_FAILED', '无法从 DSH 凭据库清除令牌；未做任何改动，请稍后重试。')
    }
  }
}

/**
 * Accept a raw token, a `Bearer ...` value, or the browser's
 * `{"value":"...","__version":"0"}` JSON. Reject anything that could split an
 * HTTP header.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeToken(raw) {
  let text = typeof raw === 'string' ? raw.trim() : ''
  if (text === '') throw new ViewerError('VALIDATION', '请先粘贴 chat.deepseek.com 的 userToken。')
  text = text.replace(/^Bearer\s+/i, '').trim()
  if (text.startsWith('{') || text.startsWith('"')) {
    try {
      const parsed = JSON.parse(text)
      if (typeof parsed === 'string') text = parsed.trim()
      else if (parsed !== null && typeof parsed === 'object' && typeof parsed.value === 'string') text = parsed.value.trim()
    } catch {
      // Let the shape check below give the actionable error instead of JSON noise.
    }
  }
  text = text.replace(/[\r\n\t]/g, '').trim()
  if (text.length < 8 || text.length > 4096) {
    throw new ViewerError('VALIDATION', 'userToken 格式不正确。请复制登录后 localStorage.userToken 中的 value；它通常是一段较长的字符串。')
  }
  if (!/^[\x21-\x7E]+$/.test(text)) {
    throw new ViewerError('VALIDATION', 'userToken 含有空白或非 ASCII 字符。请只粘贴令牌值，或粘贴完整的 JSON 对象。')
  }
  return text
}
