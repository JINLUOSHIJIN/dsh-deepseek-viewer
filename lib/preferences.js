import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { ViewerError } from './errors.js'

export const DEFAULT_PREFERENCES = Object.freeze({
  showThinking: false,
  density: 'comfortable',
  briefPoints: 6,
  briefTurns: 6,
  includeActionItems: true,
  autoBrief: true,
})

function boolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback
}

function integer(value, fallback, min, max) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

export function sanitizePreferences(patch, base = DEFAULT_PREFERENCES) {
  const source = patch !== null && typeof patch === 'object' ? patch : {}
  return {
    showThinking: boolean(source.showThinking, base.showThinking),
    density: source.density === 'compact' || source.density === 'comfortable' ? source.density : base.density,
    briefPoints: integer(source.briefPoints, base.briefPoints, 3, 12),
    briefTurns: integer(source.briefTurns, base.briefTurns, 2, 12),
    includeActionItems: boolean(source.includeActionItems, base.includeActionItems),
    autoBrief: boolean(source.autoBrief, base.autoBrief),
  }
}

/** Small JSON file under DSH's cache directory; it holds preferences only. */
export function defaultPreferencesDir(env = process.env) {
  const home = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== ''
    ? env.DSH_HOME.trim()
    : join(homedir(), '.dsh')
  return join(home, 'cache', 'deepseek-viewer')
}

export class PreferencesStore {
  constructor(ctx, options = {}) {
    const runtimeDir = ctx?.get?.('homePaths')?.cacheDir
    this.dir = options.dir ?? (typeof runtimeDir === 'string' && runtimeDir !== '' ? join(runtimeDir, 'deepseek-viewer') : defaultPreferencesDir())
    this.file = join(this.dir, 'preferences.json')
    this.value = { ...DEFAULT_PREFERENCES }
    this.loaded = false
    this.lastError = null
  }

  async load() {
    if (this.loaded) return this.value
    this.loaded = true
    try {
      const parsed = JSON.parse(await readFile(this.file, 'utf8'))
      this.value = sanitizePreferences(parsed, DEFAULT_PREFERENCES)
    } catch (error) {
      if (error?.code !== 'ENOENT') this.lastError = 'preferences-unreadable'
      this.value = { ...DEFAULT_PREFERENCES }
    }
    return this.value
  }

  get() {
    return { ...this.value }
  }

  async update(patch) {
    await this.load()
    const next = sanitizePreferences(patch, this.value)
    try {
      await mkdir(dirname(this.file), { recursive: true })
      const temp = `${this.file}.${process.pid}.tmp`
      await writeFile(temp, JSON.stringify(next, null, 2), 'utf8')
      await rename(temp, this.file)
    } catch {
      throw new ViewerError('PREFERENCES_WRITE_FAILED', '无法保存阅读偏好到 DSH 缓存目录，请检查目录权限。')
    }
    this.value = next
    this.lastError = null
    return this.get()
  }
}
