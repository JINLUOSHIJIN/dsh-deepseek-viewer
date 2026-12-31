import { ViewerError } from './errors.js'

const ROLE_IN_TOOL = '只读工具。仅当用户提到需要他在 chat.deepseek.com（DeepSeek 网页版）的历史对话、想查看原文或提炼结论时，直接调用本工具，不必再向用户索要链接或全文；不要把此工具用于 api.deepseek.com、普通知识问答或无关任务。'

function toolError(error) {
  if (error instanceof ViewerError) return new Error(error.message)
  return new Error('读取 DeepSeek 网页对话时发生内部错误，请稍后重试。')
}

function stringOutput(name, description, properties, required, handler) {
  return {
    name,
    description,
    parameters: {
      type: 'object',
      properties,
      ...(required.length > 0 ? { required } : {}),
      additionalProperties: false,
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : String(value ?? '') }],
    },
    host: 'independent',
    async execute(args) {
      try {
        return await handler(args !== null && typeof args === 'object' ? args : {})
      } catch (error) {
        throw toolError(error)
      }
    },
  }
}

const conversationParameter = {
  type: 'string',
  description: '会话 id（来自 deepseek_viewer_list / deepseek_viewer_search），或完整标题、足够唯一的标题片段，或 chat.deepseek.com 的会话链接。',
}

/**
 * Four focused tools, all backed by the same ViewerService methods as the UI.
 * Outputs are bounded Markdown with explicit continuation hints, so a model
 * never receives an unbounded conversation by accident.
 */
export function createToolDefinitions(viewer, config) {
  return [
    stringOutput(
      'deepseek_viewer_list',
      `${ROLE_IN_TOOL} 列出当前登录账号最近的 DeepSeek 网页会话，返回标题、更新时间与 id；可按标题关键词过滤。`,
      {
        query: { type: 'string', description: '可选：按标题关键词过滤（不区分大小写）。留空列出最近会话。' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: '最多返回多少个会话，默认 20，最大 50。' },
      },
      [],
      async (args) => await viewer.listForTool({ query: args.query ?? '', limit: args.limit ?? 20 }),
    ),
    stringOutput(
      'deepseek_viewer_search',
      `${ROLE_IN_TOOL} 按关键词全文搜索 DeepSeek 网页对话的标题与正文，适合只记得某个词句而不知道在哪个会话时使用。返回命中的会话 id、消息序号与上下文片段；会按需读取最近最多 maxScan 个会话，可能耗时。`,
      {
        query: { type: 'string', description: '要搜索的词句（1–120 字符）。' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: '最多返回多少处命中，默认 8，最大 20。' },
        maxScan: { type: 'integer', minimum: 1, maximum: 100, description: '最多扫描多少个最近会话，默认 30，最大 100；调大更全但更慢。' },
        includeThinking: { type: 'boolean', description: '是否也搜索思考过程（THINK）；默认 false，只搜用户提问和助手正文。' },
      },
      ['query'],
      async (args) => await viewer.searchForTool({
        query: args.query,
        limit: args.limit ?? 8,
        maxScan: args.maxScan ?? 30,
        includeThinking: args.includeThinking === true,
      }),
    ),
    stringOutput(
      'deepseek_viewer_read',
      `${ROLE_IN_TOOL} 读取指定 DeepSeek 网页会话的消息正文，可按消息范围分页。默认只显示 12 条消息、约 ${config.maxToolChars} 字符以内，并在结尾说明如何继续读取；需要完整结论时优先用 deepseek_viewer_brief。`,
      {
        conversation: conversationParameter,
        start: { type: 'integer', minimum: 1, description: '从第几条消息开始（从 1 计数），默认 1。' },
        count: { type: 'integer', minimum: 1, maximum: 60, description: '本次最多读取多少条消息，默认 12，最大 60。' },
        includeThinking: { type: 'boolean', description: '是否包含助手的思考过程（THINK）；默认 false。长思考会占用字数预算。' },
        maxChars: { type: 'integer', minimum: 1000, maximum: config.maxToolChars, description: `本次输出的最大字符数，默认 ${config.maxToolChars}，上限 ${config.maxToolChars}。` },
      },
      ['conversation'],
      async (args) => {
        const result = await viewer.read({
          conversation: args.conversation,
          start: args.start ?? 1,
          count: args.count ?? 12,
          includeThinking: args.includeThinking === true,
          maxChars: args.maxChars ?? config.maxToolChars,
        })
        return result.markdown
      },
    ),
    stringOutput(
      'deepseek_viewer_brief',
      `${ROLE_IN_TOOL} 读取并提炼指定 DeepSeek 网页会话：返回「一句话结论、核心要点、下一步/待办、问答脉络」的 Markdown 结论卡，并标注依据的消息序号。结论卡是本地抽取（不调用额外模型），适合快速掌握结论；需要更深入的推理时，再配合 deepseek_viewer_read 阅读原文。`,
      {
        conversation: conversationParameter,
        maxPoints: { type: 'integer', minimum: 3, maximum: 12, description: '核心要点最多几条，默认 6，最大 12。' },
        maxTurns: { type: 'integer', minimum: 1, maximum: 12, description: '问答脉络最多展示最近几轮，默认 6，最大 12。' },
        includeActionItems: { type: 'boolean', description: '是否提炼「下一步 / 待办」，默认 true。' },
      },
      ['conversation'],
      async (args) => {
        const result = await viewer.brief({
          conversation: args.conversation,
          maxPoints: args.maxPoints,
          maxTurns: args.maxTurns,
          includeActionItems: args.includeActionItems,
        })
        return result.markdown
      },
    ),
  ]
}

/** Register tools and return a disposer for plugin unload. */
export function registerTools(ctx, viewer, config) {
  const disposers = []
  try {
    for (const definition of createToolDefinitions(viewer, config)) {
      disposers.push(ctx.tools.register(definition))
    }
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
