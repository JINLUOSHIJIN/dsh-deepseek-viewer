import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LibraryStore, normalizeCategoryPath } from '../lib/library.js'

const session = (id, title, updatedAt, pinned = false) => ({
  id, title, createdAt: updatedAt, updatedAt, pinned, upstreamPinned: pinned,
})

async function withLibrary(run) {
  const dir = await mkdtemp(join(tmpdir(), 'dsv-library-'))
  try {
    const store = new LibraryStore({}, { dir })
    await run(store, dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('category path normalization supports hierarchy, full-width slashes and guards reserved names', () => {
  assert.equal(normalizeCategoryPath(' 工作 / DSH  '), '工作/DSH')
  assert.equal(normalizeCategoryPath('工作／DSH／插件'), '工作/DSH/插件')
  assert.equal(normalizeCategoryPath('a//b/'), 'a/b')
  for (const bad of ['', '   ', '置顶', '未分类', '全部会话', 'pinned', 'a/b/c/d/e', 'a/../b', '/'.repeat(8)]) {
    assert.throws(() => normalizeCategoryPath(bad), (error) => error.code === 'VALIDATION')
  }
})

test('upstream pinned chats are saved, sorted first, and survive later pages without the pin field', async () => {
  await withLibrary(async (store, dir) => {
    const upcoming = [
      session('newest', 'Newest', 5000, false),
      session('pinned-old', 'Pinned old', 1000, true),
      session('pinned-mid', 'Pinned mid', 3000, true),
    ]
    const merged = await store.applyUpstreamSessions(upcoming)
    assert.deepEqual(merged.map((item) => item.id), ['pinned-mid', 'pinned-old', 'newest'])
    const saved = JSON.parse(await readFile(join(dir, 'library.json'), 'utf8'))
    assert.equal(saved.pins['pinned-old'], true)
    assert.equal(saved.pins['pinned-mid'], true)
    assert.equal(saved.pins.newest, undefined)
    assert.deepEqual(Object.keys(saved.pinnedSessions).sort(), ['pinned-mid', 'pinned-old'])
    assert.equal(saved.pinnedSessions['pinned-old'].title, 'Pinned old')
    const raw = await readFile(join(dir, 'library.json'), 'utf8')
    assert.equal(raw.includes('message'), false, 'library must never contain message content')
    assert.equal(raw.includes('userToken'), false, 'library must never contain a token')

    // A later upstream page drops the pin flag and no longer returns the old chat.
    const later = await store.applyUpstreamSessions([
      session('newest', 'Newest', 6000, false),
      session('another', 'Another', 7000, false),
    ])
    assert.deepEqual(later.map((item) => item.id), ['pinned-mid', 'pinned-old', 'another', 'newest'])
    assert.equal(later.find((item) => item.id === 'pinned-old').fromSavedPin, true)
    assert.equal(later.find((item) => item.id === 'pinned-old').upstreamPinned, true)
  })
})

test('explicit local unpin overrides an upstream pin, and local pins persist snapshots', async () => {
  await withLibrary(async (store) => {
    await store.applyUpstreamSessions([
      session('up', 'Upstream pinned', 2000, true),
      session('fresh', 'Fresh chat', 1000, false),
    ])
    await store.setPin('up', false, { title: 'Upstream pinned', updatedAt: 2000, upstreamPinned: true })
    let merged = await store.applyUpstreamSessions([
      session('up', 'Upstream pinned', 2000, true),
      session('fresh', 'Fresh chat', 1000, false),
    ])
    assert.equal(merged.find((item) => item.id === 'up').pinned, false)
    assert.deepEqual(merged.map((item) => item.id), ['up', 'fresh'], 'both are unpinned, so time order applies')

    await store.setPin('fresh', true, { title: 'Fresh chat', updatedAt: 1000, upstreamPinned: false })
    merged = await store.applyUpstreamSessions([session('up', 'Upstream pinned', 2000, true)])
    assert.deepEqual(merged.map((item) => item.id), ['fresh', 'up'])
    const fresh = merged.find((item) => item.id === 'fresh')
    assert.equal(fresh.pinned, true)
    assert.equal(fresh.upstreamPinned, false)
    assert.equal(fresh.fromSavedPin, true)
  })
})

test('hierarchical categories can be created, assigned, renamed with descendants, and deleted', async () => {
  await withLibrary(async (store, dir) => {
    await store.createCategory('工作/DSH/插件')
    let state = store.getState()
    assert.deepEqual(state.categories, ['工作', '工作/DSH', '工作/DSH/插件'])

    await store.classify('c1', '工作/DSH')
    await store.classify('c2', '工作/DSH/插件')
    await store.classify('c3', '工作/DSH/插件')
    state = await store.classify('c2', null)
    assert.equal(state.assignments.c2, undefined)
    assert.equal(state.assignments.c1, '工作/DSH')

    state = await store.renameCategory('工作/DSH', '事业/新项目')
    assert.ok(state.categories.includes('事业'))
    assert.ok(state.categories.includes('事业/新项目'))
    assert.ok(state.categories.includes('事业/新项目/插件'))
    assert.equal(state.categories.some((path) => path.startsWith('工作')), false)
    assert.equal(state.assignments.c1, '事业/新项目')
    assert.equal(state.assignments.c3, '事业/新项目/插件')

    await assert.rejects(() => store.renameCategory('事业/新项目', '事业/新项目/子级'), (error) => error.code === 'VALIDATION')
    await assert.rejects(() => store.renameCategory('事业/新项目', '事业/新项目/插件/冲突'), (error) => error.code === 'VALIDATION')
    await assert.rejects(() => store.classify('c4', '不存在的分类'), (error) => error.code === 'NOT_FOUND')
    state = await store.classify('c4', '临时/新分类', { create: true })
    assert.equal(state.assignments.c4, '临时/新分类')
    assert.ok(state.categories.includes('临时'))

    state = await store.deleteCategory('事业/新项目')
    assert.equal(state.categories.some((path) => path.startsWith('事业/新项目')), false)
    assert.equal(state.assignments.c1, undefined)
    assert.equal(state.assignments.c3, undefined)
    assert.equal(state.assignments.c4, '临时/新分类', 'unrelated assignments survive')

    // Reload from disk and verify persistence round-trip.
    const reloaded = new LibraryStore({}, { dir })
    await reloaded.load()
    assert.deepEqual(reloaded.getState(), state)
  })
})

test('corrupt library data falls back to an empty state without throwing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsv-library-bad-'))
  try {
    const fs = await import('node:fs/promises')
    await fs.writeFile(join(dir, 'library.json'), '{not json', 'utf8')
    const store = new LibraryStore({}, { dir })
    await store.load()
    assert.deepEqual(store.getState(), { version: 1, categories: [], assignments: {}, pins: {}, pinnedSessions: {} })
    assert.equal(store.lastError, 'library-unreadable')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
