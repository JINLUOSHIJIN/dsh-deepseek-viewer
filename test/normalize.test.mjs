import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeHistory,
  normalizeMessage,
  normalizeSession,
  selectActiveBranch,
  toMillis,
} from '../lib/normalize.js'
import { normalizeToken } from '../lib/token-store.js'
import { resolveConfig } from '../lib/config.js'

test('normalizeToken accepts raw, Bearer and browser JSON forms', () => {
  const raw = 'abc123_DEF456-xyz789'
  assert.equal(normalizeToken(raw), raw)
  assert.equal(normalizeToken(`Bearer ${raw}`), raw)
  assert.equal(normalizeToken(JSON.stringify({ value: raw, __version: '0' })), raw)
  assert.equal(normalizeToken(` ${raw}\r\n`), raw)
  assert.equal(normalizeToken(`"${raw}"`), raw)
})

test('normalizeToken rejects empty, short, multiline and non-ASCII tokens', () => {
  for (const input of ['', '   ', 'short', 'abc def ghi jkl', 'token\r\nX-Evil: 1', '令牌令牌令牌令牌']) {
    assert.throws(() => normalizeToken(input), (error) => error.code === 'VALIDATION')
  }
})

test('normalizeSession maps seconds and milliseconds without inventing dates', () => {
  const session = normalizeSession({ id: 42, title: '  Hello\nWorld  ', updated_at: 1700000000, inserted_at: 1699999900.5 })
  assert.equal(session.id, '42')
  assert.equal(session.title, 'Hello World')
  assert.equal(session.updatedAt, 1700000000000)
  const ms = normalizeSession({ id: 'x', title: '', updated_at: 1700000000000 })
  assert.equal(ms.updatedAt, 1700000000000)
  assert.equal(ms.title, '未命名对话')
  assert.equal(toMillis(0), null)
  assert.equal(toMillis('nonsense'), null)
})

test('normalizeMessage reads fragments, THINK and legacy content', () => {
  const answer = normalizeMessage({
    message_id: 2,
    role: 'ASSISTANT',
    status: 'FINISHED',
    inserted_at: 1700000005.5,
    fragments: [
      { type: 'THINK', content: 'reasoning here' },
      { type: 'RESPONSE', content: 'Final **answer**' },
      { type: 'TOOL_SEARCH', content: 'found pages' },
    ],
  })
  assert.equal(answer.role, 'assistant')
  assert.equal(answer.thinking, 'reasoning here')
  assert.equal(answer.text, 'Final **answer**')
  assert.equal(answer.incomplete, false)
  assert.deepEqual(answer.searchNotes, ['found pages'])
  assert.equal(answer.createdAt, 1700000005500)

  const request = normalizeMessage({ role: 'USER', fragments: [{ type: 'REQUEST', content: 'question?' }] })
  assert.equal(request.role, 'user')
  assert.equal(request.text, 'question?')

  const legacy = normalizeMessage({ role: 'assistant', content: 'legacy', status: 'INCOMPLETE' })
  assert.equal(legacy.text, 'legacy')
  assert.equal(legacy.incomplete, true)
})

test('selectActiveBranch follows parent pointers only when the leaf resolves', () => {
  const messages = [
    { id: '1', parentId: null, text: 'root' },
    { id: '2', parentId: '1', text: 'old branch' },
    { id: '3', parentId: '1', text: 'active branch' },
    { id: '4', parentId: '3', text: 'active answer' },
  ]
  assert.deepEqual(selectActiveBranch(messages, '4').map((m) => m.id), ['1', '3', '4'])
  assert.deepEqual(selectActiveBranch(messages, 'missing').map((m) => m.id), ['1', '2', '3', '4'])
  assert.deepEqual(selectActiveBranch(messages, null).map((m) => m.id), ['1', '2', '3', '4'])
})

test('normalizeHistory handles live fixture shape and drops non-object rows', () => {
  const messages = normalizeHistory([
    null,
    { message_id: 1, parent_id: null, role: 'USER', inserted_at: 1700000000, fragments: [{ type: 'REQUEST', content: 'How do I export?' }] },
    { message_id: 2, parent_id: 1, role: 'ASSISTANT', status: 'FINISHED', inserted_at: 1700000005.5, fragments: [{ type: 'THINK', content: 'thinking' }, { type: 'RESPONSE', content: 'Open the menu.' }] },
  ])
  assert.equal(messages.length, 2)
  assert.equal(messages[0].text, 'How do I export?')
  assert.equal(messages[1].text, 'Open the menu.')
  assert.equal(messages[1].thinking, 'thinking')
})

test('config never allows pageSize=1, which the live fetch_page rejects', () => {
  assert.equal(resolveConfig({ pageSize: 1 }).pageSize, 2)
  assert.equal(resolveConfig({ pageSize: 0 }).pageSize, 2)
  assert.equal(resolveConfig({ pageSize: 500 }).pageSize, 100)
  assert.equal(resolveConfig({}).pageSize, 100)
  assert.equal(resolveConfig({}).allowAnonymous, true)
  assert.equal(resolveConfig({ allowAnonymous: false }).allowAnonymous, false)
})
