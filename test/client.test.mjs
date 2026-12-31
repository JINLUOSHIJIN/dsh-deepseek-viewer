import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { DeepSeekWebClient } from '../lib/deepseek-client.js'

const TOKEN = 'test-token-abcdefghijklmnopqrstuvwxyz0123456789'

async function withServer(handler, run) {
  const server = http.createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    await run(`http://127.0.0.1:${port}`)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

function json(res, value, status = 200) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(value))
}

test('client sends bearer token and parses the nested envelope', async () => {
  let seen
  await withServer((req, res) => {
    seen = { url: req.url, auth: req.headers.authorization, origin: req.headers.origin }
    if (req.url.startsWith('/api/v0/chat_session/fetch_page')) {
      json(res, { code: 0, msg: '', data: { biz_code: 0, biz_msg: '', biz_data: { chat_sessions: [{ id: 's1', title: 'T1', updated_at: 1700000000 }], has_more: false } } })
      return
    }
    if (req.url.startsWith('/api/v0/chat/history_messages')) {
      json(res, { code: 0, data: { biz_code: 0, biz_data: { chat_messages: [{ message_id: 1, role: 'USER', fragments: [{ type: 'REQUEST', content: 'hi' }] }], current_message_id: 1 } } })
      return
    }
    res.writeHead(404).end()
  }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 * 1024 })
    const list = await client.listConversations(TOKEN, { pageSize: 100, maxConversations: 100 })
    assert.equal(list.rows.length, 1)
    assert.equal(list.hasMore, false)
    assert.equal(seen.auth, `Bearer ${TOKEN}`)
    assert.equal(seen.origin, baseUrl)
    const history = await client.getHistory(TOKEN, 's1')
    assert.equal(history.rows[0].fragments[0].content, 'hi')
    assert.equal(history.currentMessageId, '1')
    assert.equal(await client.validateToken(TOKEN), true)
    assert.match(seen.url, /fetch_page\?count=20/, 'token validation must use a count accepted by the live API')
  })
})

test('validateToken never sends count=1 (live API rejects it with biz_code=1)', async () => {
  const counts = []
  await withServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    const count = Number(url.searchParams.get('count'))
    counts.push(count)
    if (count < 2) {
      json(res, { code: 0, msg: '', data: { biz_code: 1, biz_msg: 'illegal count', biz_data: null } })
      return
    }
    json(res, { code: 0, msg: '', data: { biz_code: 0, biz_msg: '', biz_data: { chat_sessions: [], has_more: false } } })
  }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 * 1024 })
    assert.equal(await client.validateToken(TOKEN), true)
    assert.ok(counts.length >= 1 && counts.every((count) => count >= 2), `unexpected counts: ${counts.join(',')}`)
  })
})

test('business errors expose only safe diagnostics, not upstream payloads or the token', async () => {
  await withServer((_req, res) => json(res, {
    code: 0,
    msg: '',
    data: { biz_code: 7, biz_msg: 'rate bucket busy; Bearer secret-token-123456789', biz_data: null, biz_toast: { content: 'private message text' } },
  }), async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 })
    await assert.rejects(() => client.validateToken(TOKEN), (error) => {
      assert.equal(error.code, 'API_ERROR')
      assert.match(error.message, /代码 7/)
      assert.match(error.message, /rate bucket busy/)
      assert.equal(error.message.includes('private message text'), false)
      assert.equal(error.message.includes(TOKEN), false)
      assert.equal(error.message.includes('secret-token-123456789'), false)
      return true
    })
  })
})

test('HTTP 200 INVALID_TOKEN is mapped to TOKEN_INVALID', async () => {
  await withServer((_req, res) => json(res, { code: 40003, msg: 'INVALID_TOKEN', data: null }), async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 })
    await assert.rejects(
      () => client.listConversations(TOKEN, { pageSize: 10, maxConversations: 10 }),
      (error) => error.code === 'TOKEN_INVALID' && !error.message.includes(TOKEN),
    )
    await assert.rejects(() => client.validateToken(TOKEN), (error) => error.code === 'TOKEN_INVALID')
  })
})

test('HTTP 401 and 429 map to actionable errors', async () => {
  await withServer((req, res) => {
    res.writeHead(req.url.includes('429') ? 429 : 401).end('no')
  }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 })
    await assert.rejects(() => client.validateToken(TOKEN), (error) => error.code === 'TOKEN_INVALID')
  })
  await withServer((_req, res) => { res.writeHead(429).end() }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 })
    await assert.rejects(() => client.validateToken(TOKEN), (error) => error.code === 'RATE_LIMITED')
  })
})

test('bad JSON, oversized responses and timeouts are stable errors', async () => {
  await withServer((_req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<html>login</html>') }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 })
    await assert.rejects(() => client.validateToken(TOKEN), (error) => error.code === 'BAD_RESPONSE')
  })
  await withServer((_req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ code: 0, data: { biz_data: { chat_sessions: [], pad: 'x'.repeat(5000) } } })) }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 512 })
    await assert.rejects(() => client.validateToken(TOKEN), (error) => error.code === 'RESPONSE_TOO_LARGE')
  })
  await withServer((_req, res) => { setTimeout(() => json(res, { code: 0 }), 500) }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 80, maxResponseBytes: 1024 })
    await assert.rejects(() => client.validateToken(TOKEN), (error) => error.code === 'TIMEOUT')
  })
})

test('listConversations caps at maxConversations and reports has_more without a cursor', async () => {
  let calls = 0
  await withServer((_req, res) => {
    calls += 1
    json(res, {
      code: 0,
      data: { biz_code: 0, biz_data: { chat_sessions: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }], has_more: true } },
    })
  }, async (baseUrl) => {
    const client = new DeepSeekWebClient({ baseUrl, timeoutMs: 2000, maxResponseBytes: 1024 })
    const result = await client.listConversations(TOKEN, { pageSize: 3, maxConversations: 2 })
    assert.equal(result.rows.length, 2)
    assert.equal(result.hasMore, true)
    assert.equal(result.pages, 1)
    assert.equal(calls, 1)
  })
})
