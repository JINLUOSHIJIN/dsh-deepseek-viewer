import { publicError, safeLogText, ViewerError } from './errors.js'

export const ROUTE_PREFIX = '/__deepseek-viewer'
const BODY_LIMIT_BYTES = 64 * 1024
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

function sendJson(response, status, value) {
  const text = JSON.stringify(value)
  response.writeHead(status, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8',
    'x-content-type-options': 'nosniff',
  })
  response.end(text)
}

function loopbackAuthority(authority) {
  try {
    const parsed = new URL(`http://${authority}`)
    if (!LOOPBACK.has(parsed.hostname.toLowerCase())) return null
    return `loopback:${parsed.port === '' ? '80' : parsed.port}`
  } catch {
    return null
  }
}

function isSameOrigin(request) {
  const host = request.headers.host
  const hostKey = host === undefined ? null : loopbackAuthority(host)
  if (hostKey === null) return false
  const origin = request.headers.origin
  if (origin === undefined || origin === '') return true
  try {
    const url = new URL(origin)
    if (url.protocol === 'dsh-app:') return true
    return loopbackAuthority(url.host) === hostKey
  } catch {
    return false
  }
}

async function readJsonBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > BODY_LIMIT_BYTES) {
      const error = new Error('request body too large')
      error.code = 'BODY_TOO_LARGE'
      throw error
    }
    chunks.push(buffer)
  }
  if (chunks.length === 0) return {}
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (text === '') return {}
  try {
    const parsed = JSON.parse(text)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      const error = new Error('invalid JSON body')
      error.code = 'BAD_JSON'
      throw error
    }
    return parsed
  } catch (error) {
    if (error?.code === 'BAD_JSON') throw error
    const wrapped = new Error('invalid JSON body')
    wrapped.code = 'BAD_JSON'
    throw wrapped
  }
}

/**
 * Same-origin JSON routes on the Web carrier; every route is loopback-only.
 * They share the ViewerService with the tools and never return credentials.
 */
export function registerRoutes(scoped, { viewer, preferences }) {
  const logger = scoped?.logger
  const warn = (message) => {
    try { logger?.warn?.(`[deepseek-viewer] ${message}`) } catch { /* logging must not break a route */ }
  }
  const disposers = []

  function get(path, handler) {
    disposers.push(scoped.webServer.register({
      kind: 'exact',
      path: `${ROUTE_PREFIX}${path}`,
      handler: async (request, response) => {
        if (request.method !== 'GET') {
          response.writeHead(405, { allow: 'GET' })
          response.end()
          return
        }
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { ok: false, error: { code: 'FORBIDDEN', message: '只能从本机 DSH 页面访问。' } })
          return
        }
        try {
          const result = await handler()
          sendJson(response, 200, { ok: true, ...result })
        } catch (error) {
          const { status, body } = publicError(error)
          if (status >= 500) warn(`${path} failed: ${error?.code ?? 'INTERNAL'} ${safeLogText(error, [], 160)}`)
          sendJson(response, status, body)
        }
      },
    }))
  }

  function post(path, handler) {
    disposers.push(scoped.webServer.register({
      kind: 'exact',
      path: `${ROUTE_PREFIX}${path}`,
      handler: async (request, response) => {
        if (request.method !== 'POST') {
          response.writeHead(405, { allow: 'POST' })
          response.end()
          return
        }
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { ok: false, error: { code: 'FORBIDDEN', message: '只能从本机 DSH 页面访问。' } })
          return
        }
        let body
        try {
          body = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error?.code === 'BODY_TOO_LARGE'
          sendJson(response, tooLarge ? 413 : 400, {
            ok: false,
            error: { code: tooLarge ? 'BODY_TOO_LARGE' : 'BAD_JSON', message: tooLarge ? '请求体过大。' : '请求格式不是有效的 JSON。' },
          })
          return
        }
        try {
          const result = await handler(body)
          sendJson(response, 200, { ok: true, ...(result ?? {}) })
        } catch (error) {
          const { status, body: failure } = publicError(error)
          if (status >= 500) warn(`${path} failed: ${error?.code ?? 'INTERNAL'} ${safeLogText(error, [], 160)}`)
          sendJson(response, status, failure)
        }
      },
    }))
  }

  try {
    get('/status', async () => await viewer.status())
    // One exact route per pathname: the carrier keys its table by path, so GET
    // and POST for preferences share one handler that dispatches on method.
    disposers.push(scoped.webServer.register({
      kind: 'exact',
      path: `${ROUTE_PREFIX}/preferences`,
      handler: async (request, response) => {
        if (request.method !== 'GET' && request.method !== 'POST') {
          response.writeHead(405, { allow: 'GET, POST' })
          response.end()
          return
        }
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { ok: false, error: { code: 'FORBIDDEN', message: '只能从本机 DSH 页面访问。' } })
          return
        }
        if (request.method === 'GET') {
          try {
            sendJson(response, 200, { ok: true, preferences: await preferences.load() })
          } catch (error) {
            const { status, body } = publicError(error)
            sendJson(response, status, body)
          }
          return
        }
        let body
        try {
          body = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error?.code === 'BODY_TOO_LARGE'
          sendJson(response, tooLarge ? 413 : 400, {
            ok: false,
            error: { code: tooLarge ? 'BODY_TOO_LARGE' : 'BAD_JSON', message: tooLarge ? '请求体过大。' : '请求格式不是有效的 JSON。' },
          })
          return
        }
        try {
          const updated = await preferences.update(body?.preferences ?? body)
          sendJson(response, 200, { ok: true, preferences: updated })
        } catch (error) {
          const { status, body: failure } = publicError(error)
          if (status >= 500) warn(`preferences failed: ${error?.code ?? 'INTERNAL'} ${safeLogText(error, [], 160)}`)
          sendJson(response, status, failure)
        }
      },
    }))
    // Library: categories, assignments, pin overrides + saved pinned snapshots.
    disposers.push(scoped.webServer.register({
      kind: 'exact',
      path: `${ROUTE_PREFIX}/library`,
      handler: async (request, response) => {
        if (request.method !== 'GET' && request.method !== 'POST') {
          response.writeHead(405, { allow: 'GET, POST' })
          response.end()
          return
        }
        if (!isSameOrigin(request)) {
          sendJson(response, 403, { ok: false, error: { code: 'FORBIDDEN', message: '只能从本机 DSH 页面访问。' } })
          return
        }
        if (request.method === 'GET') {
          try {
            sendJson(response, 200, { ok: true, library: await viewer.libraryState() })
          } catch (error) {
            const { status, body } = publicError(error)
            sendJson(response, status, body)
          }
          return
        }
        let body
        try {
          body = await readJsonBody(request)
        } catch (error) {
          const tooLarge = error?.code === 'BODY_TOO_LARGE'
          sendJson(response, tooLarge ? 413 : 400, {
            ok: false,
            error: { code: tooLarge ? 'BODY_TOO_LARGE' : 'BAD_JSON', message: tooLarge ? '请求体过大。' : '请求格式不是有效的 JSON。' },
          })
          return
        }
        try {
          let library
          if (body.action === 'assign') {
            library = await viewer.assignCategory({
              conversationId: body.conversationId,
              categoryPath: body.categoryPath === null || body.categoryPath === undefined || body.categoryPath === '' ? null : body.categoryPath,
              createCategory: body.createCategory === true,
            })
          } else if (body.action === 'pin') {
            library = await viewer.setPin({
              conversationId: body.conversationId,
              pinned: body.pinned === true,
              session: body.session !== null && typeof body.session === 'object' ? body.session : null,
            })
          } else if (body.action === 'createCategory') {
            library = await viewer.createCategory({ path: body.path })
          } else if (body.action === 'renameCategory') {
            library = await viewer.renameCategory({ path: body.path, newPath: body.newPath })
          } else if (body.action === 'deleteCategory') {
            library = await viewer.deleteCategory({ path: body.path })
          } else {
            throw new ViewerError('VALIDATION', '未知的分类/置顶操作。')
          }
          sendJson(response, 200, { ok: true, library })
        } catch (error) {
          const { status, body: failure } = publicError(error)
          if (status >= 500) warn(`library failed: ${error?.code ?? 'INTERNAL'} ${safeLogText(error, [], 160)}`)
          sendJson(response, status, failure)
        }
      },
    }))
    post('/list', async (body) => {
      const result = await viewer.list({
        query: typeof body.query === 'string' ? body.query : '',
        limit: body.limit,
        force: body.force === true,
      })
      return result
    })
    post('/search', async (body) => {
      return await viewer.search({
        query: typeof body.query === 'string' ? body.query : '',
        limit: body.limit,
        maxScan: body.maxScan,
        includeThinking: body.includeThinking === true,
      })
    })
    post('/read', async (body) => {
      if (typeof body.id !== 'string' || body.id.trim() === '') {
        return await viewer.read({ conversation: body.conversation, full: true, force: body.force === true })
      }
      return await viewer.read({
        conversation: body.id,
        full: body.full === true,
        includeThinking: body.includeThinking === true,
        start: body.start,
        count: body.count,
        maxChars: body.maxChars,
        force: body.force === true,
      })
    })
    post('/brief', async (body) => {
      return await viewer.brief({
        conversation: typeof body.id === 'string' ? body.id : body.conversation,
        maxPoints: body.maxPoints,
        maxTurns: body.maxTurns,
        includeActionItems: body.includeActionItems,
        force: body.force === true,
      })
    })
    post('/token', async (body) => {
      const status = await viewer.setToken(typeof body.token === 'string' ? body.token : '')
      return { status }
    })
    post('/token/clear', async () => {
      const status = await viewer.clearToken()
      return { status }
    })
    post('/cache/clear', async () => {
      viewer.clearCache()
      return { cleared: true }
    })
  } catch (error) {
    for (const dispose of disposers.reverse()) {
      try { dispose() } catch { /* best effort */ }
    }
    throw error
  }

  return () => {
    for (const dispose of disposers.reverse()) {
      try { dispose() } catch { /* best effort */ }
    }
  }
}
