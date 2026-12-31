import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveConfig, DEFAULT_CONFIG } from '../lib/config.js'
import { DeepSeekWebClient } from '../lib/deepseek-client.js'
import { LibraryStore } from '../lib/library.js'
import { PreferencesStore } from '../lib/preferences.js'
import { registerRoutes } from '../lib/routes.js'
import { TokenStore } from '../lib/token-store.js'
import { createToolDefinitions } from '../lib/tools.js'
import { ViewerService } from '../lib/viewer-service.js'

const VALID_TOKEN = 'valid-token-abcdefghijklmnopqrstuvwxyz0123456789'
const REF = 'DEEPSEEK_WEB_TOKEN'

const SESSIONS = [
  { id: 's-deploy', title: '部署方案', updated_at: 1700000500, inserted_at: 1700000100 },
  { id: 's-backup', title: '备份策略', updated_at: 1700000400, inserted_at: 1700000200, pinned: true },
  { id: 's-trip', title: '周末旅行计划', updated_at: 1700000300, inserted_at: 1700000300 },
]

const HISTORIES = {
  's-deploy': [
    { message_id: 1, parent_id: null, role: 'USER', inserted_at: 1700000101, fragments: [{ type: 'REQUEST', content: '我们应该怎么部署这个服务？' }] },
    { message_id: 2, parent_id: 1, role: 'ASSISTANT', status: 'FINISHED', inserted_at: 1700000102, fragments: [{ type: 'THINK', content: '先比较两种部署方式。' }, { type: 'RESPONSE', content: '## 方案对比\n- 方案 A：单机部署\n- 方案 B：容器集群\n\n## 结论\n当前流量下建议先单机部署，日活超过 1 万再迁移到容器集群。\n\n## 下一步\n- 在测试环境验证单机部署\n- 设置监控告警' }] },
    { message_id: 3, parent_id: 2, role: 'USER', inserted_at: 1700000103, fragments: [{ type: 'REQUEST', content: '需要备份吗？' }] },
    { message_id: 4, parent_id: 3, role: 'ASSISTANT', status: 'FINISHED', inserted_at: 1700000104, fragments: [{ type: 'RESPONSE', content: '## 总结\n每天凌晨做一次全量备份，并保留 14 天。' }] },
  ],
  's-backup': [
    { message_id: 10, parent_id: null, role: 'USER', inserted_at: 1700000201, fragments: [{ type: 'REQUEST', content: '备份怎么做？' }] },
    { message_id: 11, parent_id: 10, role: 'ASSISTANT', status: 'FINISHED', inserted_at: 1700000202, fragments: [{ type: 'RESPONSE', content: '结论：备份文件应加密后存到异地，并每季度演练恢复。' }] },
  ],
  's-trip': [
    { message_id: 20, parent_id: null, role: 'USER', inserted_at: 1700000301, fragments: [{ type: 'REQUEST', content: '周末去哪儿？' }] },
    { message_id: 21, parent_id: 20, role: 'ASSISTANT', status: 'FINISHED', inserted_at: 1700000302, fragments: [{ type: 'RESPONSE', content: '结论：去近郊徒步，带上雨具。' }] },
  ],
}

function json(res, value, status = 200) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(value))
}

function makeCredentialService(store) {
  return {
    async describe(ref) {
      return { configured: store.has(ref), writable: true, source: store.has(ref) ? 'stored' : undefined, masked: undefined }
    },
    async resolve(ref) {
      return store.has(ref) ? { value: store.get(ref), source: 'stored' } : undefined
    },
    async set(ref, value) { store.set(ref, value) },
    async unset(ref) { store.delete(ref) },
  }
}

test('service, routes and tools work end to end against a realistic mock DeepSeek API', async () => {
  const apiCalls = []
  const api = http.createServer((req, res) => {
    apiCalls.push({ url: req.url, auth: req.headers.authorization })
    if (req.headers.authorization !== `Bearer ${VALID_TOKEN}`) {
      json(res, { code: 40003, msg: 'INVALID_TOKEN', data: null, toast: { content: 'signed out' } })
      return
    }
    if (req.url.startsWith('/api/v0/chat_session/fetch_page')) {
      json(res, { code: 0, msg: '', data: { biz_code: 0, biz_msg: '', biz_data: { chat_sessions: SESSIONS, has_more: false } } })
      return
    }
    if (req.url.startsWith('/api/v0/chat/history_messages')) {
      const id = new URL(req.url, 'http://x').searchParams.get('chat_session_id')
      if (!HISTORIES[id]) {
        json(res, { code: 0, data: { biz_code: 0, biz_data: { chat_messages: [] } } })
        return
      }
      json(res, { code: 0, data: { biz_code: 0, biz_data: { chat_messages: HISTORIES[id] } } })
      return
    }
    res.writeHead(404).end()
  })
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve))
  const apiBase = `http://127.0.0.1:${api.address().port}`

  const routeMap = new Map()
  const scoped = {
    logger: { warn() {} },
    webServer: {
      register(route) {
        routeMap.set(route.path, route.handler)
        return () => routeMap.delete(route.path)
      },
    },
  }
  const app = http.createServer((req, res) => {
    const handler = routeMap.get(new URL(req.url, 'http://x').pathname)
    if (!handler) { res.writeHead(404).end('not found'); return }
    Promise.resolve(handler(req, res)).catch(() => { res.writeHead(500).end() })
  })
  const dir = await mkdtemp(join(tmpdir(), 'dsh-deepseek-viewer-'))
  let viewer
  let toolDefs
  let prefStore
  try {
    const creds = new Map()
    const fakeCtx = { get: (name) => (name === 'credentials' ? makeCredentialService(creds) : undefined) }
    const config = resolveConfig({
      ...DEFAULT_CONFIG,
      baseUrl: apiBase,
      pageSize: 100,
      requestTimeoutMs: 3000,
      cacheTtlMs: 60000,
    })
    prefStore = new PreferencesStore(fakeCtx, { dir })
    const libraryStore = new LibraryStore(fakeCtx, { dir: join(dir, 'library') })
    viewer = new ViewerService({
      config,
      client: new DeepSeekWebClient({ baseUrl: apiBase, timeoutMs: config.requestTimeoutMs, maxResponseBytes: config.maxResponseBytes }),
      tokenStore: new TokenStore(fakeCtx, REF),
      preferences: prefStore,
      library: libraryStore,
    })
    registerRoutes(scoped, { viewer, preferences: prefStore })
    toolDefs = createToolDefinitions(viewer, config)
    await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
    const base = `http://127.0.0.1:${app.address().port}`
    const request = async (path, body, headers = {}) => {
      const response = await fetch(`${base}${path}`, body === undefined ? { headers } : {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      })
      const text = await response.text()
      return { status: response.status, json: JSON.parse(text), text }
    }
    const post = (path, body, headers) => request(path, body, headers)

    // 1. No token, anonymous mode on by default: status is honest, the public
    // attempt carries no Authorization header, and a login-required upstream
    // still gives an actionable error.
    let status = await request('/__deepseek-viewer/status')
    assert.equal(status.status, 200)
    assert.equal(status.json.connected, true)
    assert.equal(status.json.anonymous, true)
    assert.equal(status.json.token.configured, false)
    assert.equal(status.json.config.allowAnonymous, true)
    assert.equal(status.json.login.requiresToken, false)
    assert.equal(status.json.readOnly, true)
    assert.equal(status.json.preferences.briefPoints, 6)
    const noToken = await post('/__deepseek-viewer/list', {})
    assert.equal(noToken.status, 401)
    assert.equal(noToken.json.error.code, 'TOKEN_INVALID')
    assert.match(noToken.json.error.message, /DeepSeek 对话/)
    assert.equal(apiCalls.some((call) => call.url.startsWith('/api/v0/chat_session/fetch_page') && call.auth === undefined), true)

    // 2. Invalid tokens are rejected before anything is stored.
    const invalid = await post('/__deepseek-viewer/token', { token: 'wrong-token-abcdefghijklmnop' })
    assert.equal(invalid.status, 401)
    assert.equal(invalid.json.error.code, 'TOKEN_INVALID')
    assert.equal(creds.has(REF), false)
    assert.equal(invalid.text.includes('wrong-token-abcdefghijklmnop'), false)

    // 3. A browser JSON token is normalized, validated, and stored; no route echoes it.
    const saved = await post('/__deepseek-viewer/token', { token: JSON.stringify({ value: VALID_TOKEN, __version: '0' }) })
    assert.equal(saved.status, 200)
    assert.equal(saved.json.status.connected, true)
    assert.equal(creds.get(REF), VALID_TOKEN)
    assert.equal(saved.text.includes(VALID_TOKEN), false)
    status = await request('/__deepseek-viewer/status')
    assert.equal(status.json.connected, true)
    assert.equal(status.text.includes(VALID_TOKEN), false)

    // 4. List is sorted pinned-first, then by update time. The upstream pin is saved.
    const listed = await post('/__deepseek-viewer/list', { limit: 20 })
    assert.equal(listed.status, 200)
    assert.deepEqual(listed.json.sessions.map((s) => s.id), ['s-backup', 's-deploy', 's-trip'])
    assert.equal(listed.json.sessions[0].pinned, true)
    assert.equal(listed.json.sessions[0].upstreamPinned, true)
    assert.equal(listed.json.total, 3)
    const filtered = await post('/__deepseek-viewer/list', { query: '备份' })
    assert.deepEqual(filtered.json.sessions.map((s) => s.id), ['s-backup'])

    // 4b. Library: upstream pin is persisted; categories are hierarchical; pins reorder the list.
    let library = await request('/__deepseek-viewer/library')
    assert.equal(library.status, 200)
    assert.equal(library.json.library.pins['s-backup'], true)
    assert.equal(library.json.library.pinnedSessions['s-backup'].title, '备份策略')
    let libAction = await post('/__deepseek-viewer/library', { action: 'assign', conversationId: 's-deploy', categoryPath: '工作/DSH', createCategory: true })
    assert.equal(libAction.status, 200)
    assert.deepEqual(libAction.json.library.categories, ['工作', '工作/DSH'])
    assert.equal(libAction.json.library.assignments['s-deploy'], '工作/DSH')
    libAction = await post('/__deepseek-viewer/library', {
      action: 'pin', conversationId: 's-trip', pinned: true,
      session: { id: 's-trip', title: '周末旅行计划', updatedAt: 1700000300000, upstreamPinned: false },
    })
    assert.equal(libAction.status, 200)
    assert.equal(libAction.json.library.pins['s-trip'], true)
    assert.equal(libAction.json.library.pinnedSessions['s-trip'].upstreamPinned, false)
    const afterPin = await post('/__deepseek-viewer/list', { limit: 20 })
    assert.deepEqual(afterPin.json.sessions.map((s) => s.id), ['s-backup', 's-trip', 's-deploy'])
    libAction = await post('/__deepseek-viewer/library', { action: 'renameCategory', path: '工作/DSH', newPath: '事业/新项目' })
    assert.equal(libAction.status, 200)
    assert.ok(libAction.json.library.categories.includes('事业/新项目'))
    assert.equal(libAction.json.library.assignments['s-deploy'], '事业/新项目')
    libAction = await post('/__deepseek-viewer/library', { action: 'deleteCategory', path: '事业' })
    assert.equal(libAction.status, 200)
    assert.deepEqual(libAction.json.library.categories, [])
    assert.equal(libAction.json.library.assignments['s-deploy'], undefined)
    const badAction = await post('/__deepseek-viewer/library', { action: 'createCategory', path: '置顶' })
    assert.equal(badAction.status, 400)
    assert.equal(badAction.json.error.code, 'VALIDATION')

    // 5. Full read returns structured text + thinking even when hidden in the UI.
    const read = await post('/__deepseek-viewer/read', { id: 's-deploy', full: true })
    assert.equal(read.status, 200)
    assert.equal(read.json.messages.length, 4)
    assert.equal(read.json.messages[1].thinking, '先比较两种部署方式。')
    assert.match(read.json.markdown, /方案 A：单机部署/)
    assert.match(read.json.markdown, /<summary>思考过程<\/summary>/)

    // 6. Brief returns cited, structured conclusions and Markdown.
    const brief = await post('/__deepseek-viewer/brief', { id: 's-deploy' })
    assert.equal(brief.status, 200)
    assert.match(brief.json.brief.conclusion.text, /保留 14 天/)
    assert.equal(brief.json.brief.conclusion.messageIndex, 4)
    assert.ok(brief.json.brief.keyPoints.length > 0)
    assert.match(brief.json.markdown, /# 结论卡：部署方案/)

    // 7. Full-text search finds messages across conversations.
    const search = await post('/__deepseek-viewer/search', { query: '异地', maxScan: 10 })
    assert.equal(search.status, 200)
    assert.equal(search.json.matches[0].conversationId, 's-backup')
    assert.match(search.json.matches[0].snippet, /异地/)

    // 8. Preferences persist and govern the default brief shape.
    const savedPrefs = await post('/__deepseek-viewer/preferences', { preferences: { briefPoints: 3, briefTurns: 2, showThinking: true, density: 'compact' } })
    assert.equal(savedPrefs.status, 200)
    assert.equal(savedPrefs.json.preferences.briefPoints, 3)
    assert.equal(savedPrefs.json.preferences.showThinking, true)
    const onDisk = JSON.parse(await readFile(join(dir, 'preferences.json'), 'utf8'))
    assert.equal(onDisk.density, 'compact')
    const briefWithPrefs = await post('/__deepseek-viewer/brief', { id: 's-deploy' })
    assert.ok(briefWithPrefs.json.brief.turns.length <= 2)
    assert.ok(briefWithPrefs.json.brief.keyPoints.length <= 3)

    // 9. Cross-origin POST is refused and changes nothing.
    const evil = await post('/__deepseek-viewer/cache/clear', {}, { origin: 'https://evil.example' })
    assert.equal(evil.status, 403)
    assert.equal(evil.json.error.code, 'FORBIDDEN')
    const sameOrigin = await post('/__deepseek-viewer/cache/clear', {}, { origin: base })
    assert.equal(sameOrigin.status, 200)

    // 10. Tools share the same service and produce bounded Markdown.
    const byName = new Map(toolDefs.map((tool) => [tool.name, tool]))
    assert.deepEqual([...byName.keys()], ['deepseek_viewer_list', 'deepseek_viewer_search', 'deepseek_viewer_read', 'deepseek_viewer_brief'])
    const listText = await byName.get('deepseek_viewer_list').execute({ query: '备份' }, {})
    assert.match(listText, /\[置顶·原站\] 备份策略/)
    assert.match(listText, /s-backup/)
    const readText = await byName.get('deepseek_viewer_read').execute({ conversation: '部署方案', count: 2, maxChars: 3000 }, {})
    assert.match(readText, /消息 #1–#2/)
    assert.match(readText, /start=3/)
    const briefText = await byName.get('deepseek_viewer_brief').execute({ conversation: 's-deploy', maxTurns: 2 }, {})
    assert.match(briefText, /# 结论卡：部署方案/)
    const searchText = await byName.get('deepseek_viewer_search').execute({ query: '备份', maxScan: 3 }, {})
    assert.match(searchText, /全文搜索「备份」/)

    // 11. Clearing the token removes access and the cache; the tokenless state
    // falls back to anonymous mode (so the login-required upstream rejects it).
    const cleared = await post('/__deepseek-viewer/token/clear', {})
    assert.equal(cleared.status, 200)
    assert.equal(cleared.json.status.connected, true)
    assert.equal(cleared.json.status.anonymous, true)
    assert.equal(cleared.json.status.token.configured, false)
    assert.equal(creds.has(REF), false)
    const afterClear = await post('/__deepseek-viewer/list', {})
    assert.equal(afterClear.status, 401)
    assert.equal(afterClear.json.error.code, 'TOKEN_INVALID')
  } finally {
    await new Promise((resolve) => app.close(resolve))
    await new Promise((resolve) => api.close(resolve))
    await rm(dir, { recursive: true, force: true })
  }
})
