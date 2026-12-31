import { resolveConfig } from './config.js'
import { DeepSeekWebClient } from './deepseek-client.js'
import { LibraryStore } from './library.js'
import { PreferencesStore } from './preferences.js'
import { registerRoutes } from './routes.js'
import { TokenStore } from './token-store.js'
import { registerTools } from './tools.js'
import { ViewerService } from './viewer-service.js'

export const name = 'deepseek-viewer'
export const inject = ['tools']

/**
 * Host entry: one read-only service, four tools, and loopback JSON routes for
 * the Web workbench. Optional services are resolved at use time so the plugin
 * still loads in profiles without a Web carrier or credential store.
 */
export function apply(ctx, rawConfig) {
  const config = resolveConfig(rawConfig)
  const tokenStore = new TokenStore(ctx, config.credentialRef)
  const client = new DeepSeekWebClient({
    baseUrl: config.baseUrl,
    timeoutMs: config.requestTimeoutMs,
    maxResponseBytes: config.maxResponseBytes,
  })
  const preferences = new PreferencesStore(ctx)
  const library = new LibraryStore(ctx)
  const viewer = new ViewerService({ config, client, tokenStore, preferences, library })

  if (typeof ctx.provide === 'function') ctx.provide('deepseekViewer', viewer.publicApi())

  const disposeTools = registerTools(ctx, viewer, config)
  if (typeof ctx.effect === 'function') {
    ctx.effect(() => disposeTools, 'deepseek-viewer: agent tools')
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (scoped) => {
      if (typeof scoped.effect === 'function') {
        scoped.effect(
          () => registerRoutes(scoped, { viewer, preferences }),
          'deepseek-viewer: web routes',
        )
      } else {
        registerRoutes(scoped, { viewer, preferences })
      }
    })

    // Make the capability discoverable to every Agent in the profile, so a
    // request such as “用我 DeepSeek 上聊过的内容” triggers the read-only tools
    // directly instead of asking the user for a link or pasted transcript.
    ctx.inject(['systemPrompt'], (scoped) => {
      const register = () => scoped.systemPrompt.context({
        name: 'deepseek-viewer',
        order: 230,
        interpolate: false,
        text: 'DeepSeek 网页对话（只读能力）：当用户提到“我的 DeepSeek 对话 / 在 DeepSeek 网页聊过 / DeepSeek 上的结论 / 帮我找某段对话”等，需要 chat.deepseek.com 的历史内容时，直接使用 deepseek_viewer_search（有关键词时）或 deepseek_viewer_list 找到会话，再用 deepseek_viewer_read 读取原文、deepseek_viewer_brief 取带引用的结论卡，并把读到的内容直接用于回答；不要向用户索要对话链接或全文。若工具提示未连接或令牌失效，请引导用户在 DSH 侧边栏「DeepSeek 对话」中自行连接或更新；绝不要让用户在聊天里粘贴 userToken。工具只读，不修改网页端；列表已把原站置顶与用户保存的置顶优先排列。',
      })
      if (typeof scoped.effect === 'function') scoped.effect(register, 'deepseek-viewer: agent prompt context')
      else register()
    })
  }
}
