import { CHAT_URL_PREFIX } from './config.js'

const ROLE_LABEL = Object.freeze({ user: '用户', assistant: 'DeepSeek', title: '标题' })

export function conversationUrl(id) {
  return `${CHAT_URL_PREFIX}${encodeURIComponent(id)}`
}

export function formatTime(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '时间未知'
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
  }
}

export function formatSessionList({ sessions, query = '', limit = 20, total = sessions.length, hasMore = false }) {
  if (sessions.length === 0) {
    if (query !== '') return `没有标题包含「${query}」的会话（当前可访问 ${total} 个）。可以改用 deepseek_viewer_search 做全文检索。`
    return '当前 DeepSeek 网页账号下没有可读取的会话。'
  }
  const lines = []
  lines.push(query === ''
    ? `DeepSeek 网页会话（置顶优先，其余按最近更新；显示 ${sessions.length} / ${total} 个${hasMore ? '，网页接口另有更早会话未返回' : ''}）：`
    : `标题包含「${query}」的会话（${sessions.length} 个${sessions.length >= limit ? '，已达显示上限' : ''}）：`)
  lines.push('')
  sessions.forEach((session, index) => {
    const tag = session.pinned === true ? `[置顶${session.upstreamPinned === true ? '·原站' : ''}] ` : ''
    lines.push(`${index + 1}. ${tag}${session.title}`)
    lines.push(`   ${formatTime(session.updatedAt)} · id: ${session.id}`)
  })
  lines.push('')
  lines.push('下一步：用 deepseek_viewer_read(conversation="id 或完整标题") 读正文，或用 deepseek_viewer_brief(conversation="…") 直接取结论卡。')
  return lines.join('\n')
}

export function formatSearchResults({ query, matches, scanned, totalCandidates, truncatedScan, failedCount = 0, limit }) {
  if (matches.length === 0) {
    return `在 ${scanned} 个会话的正文中没有找到「${query}」${truncatedScan ? `（共 ${totalCandidates} 个会话，本次只扫描了最近 ${scanned} 个；可调大 maxScan）` : ''}${failedCount > 0 ? `；另有 ${failedCount} 个会话读取失败未计入` : ''}。`
  }
  const lines = []
  lines.push(`全文搜索「${query}」：扫描 ${scanned}/${totalCandidates} 个会话，命中 ${matches.length} 处${matches.length >= limit ? '（已达显示上限）' : ''}${truncatedScan ? '；未扫描全部会话，可调大 maxScan' : ''}${failedCount > 0 ? `；${failedCount} 个会话读取失败未计入` : ''}。`)
  lines.push('')
  for (const match of matches) {
    lines.push(`- ${match.pinned === true ? '**[置顶]** ' : ''}**${match.title}**（id: ${match.conversationId}）`)
    lines.push(`  - 消息 #${match.messageIndex} · ${ROLE_LABEL[match.role] ?? match.role}：${match.snippet}`)
  }
  lines.push('')
  lines.push('下一步：用 deepseek_viewer_read(conversation="会话 id") 读取命中会话的正文。')
  return lines.join('\n')
}

function messageBlock(message, index, { includeThinking }) {
  const label = ROLE_LABEL[message.role] ?? message.role
  const lines = []
  lines.push(`## ${label} · 消息 #${index}`)
  if (message.incomplete) lines.push('> 注意：这条回复在 DeepSeek 网页端尚未完成（状态非 FINISHED）。')
  lines.push('')
  if (includeThinking && message.thinking) {
    lines.push('<details>')
    lines.push('<summary>思考过程</summary>')
    lines.push('')
    lines.push(message.thinking)
    lines.push('')
    lines.push('</details>')
    lines.push('')
  }
  if (message.text !== '') lines.push(message.text)
  else lines.push('*（这条消息在网页端没有可显示的文本内容）*')
  lines.push('')
  return lines.join('\n')
}

/**
 * Format a bounded slice of messages as Markdown.
 * @param {object} conversation
 * @param {Array} messages already sliced to the requested range
 * @param {{includeThinking?:boolean,startIndex?:number,totalMessages?:number,maxChars?:number}} options
 */
export function formatConversationMarkdown(conversation, messages, options = {}) {
  const includeThinking = options.includeThinking === true
  const startIndex = Math.max(1, options.startIndex ?? 1)
  const totalMessages = options.totalMessages ?? (startIndex - 1 + messages.length)
  const maxChars = Math.max(500, options.maxChars ?? 12000)
  const headerLines = [
    `# ${conversation.title}`,
    '',
    `> 来源：${conversation.url}  `,
    `> 更新时间：${formatTime(conversation.updatedAt)} · 共 ${totalMessages} 条消息`,
    '',
    '',
  ]
  const header = headerLines.join('\n')
  if (messages.length === 0) {
    return {
      markdown: `${header}*（这个会话在网页端没有可读取的消息）*\n`,
      shownStart: 0,
      shownEnd: 0,
      shownCount: 0,
      nextStart: null,
      truncatedByChars: false,
    }
  }
  let body = ''
  let shownCount = 0
  let truncatedByChars = false
  let nextStart = null
  for (let i = 0; i < messages.length; i += 1) {
    const index = startIndex + i
    const block = messageBlock(messages[i], index, { includeThinking })
    const remaining = maxChars - header.length - body.length - 120
    if (block.length <= remaining) {
      body += block
      shownCount += 1
      continue
    }
    // The next message does not fit whole. If nothing has been shown yet, show a
    // clearly marked prefix so a single huge message is still useful.
    if (shownCount === 0) {
      const room = Math.max(120, remaining)
      body += `${block.slice(0, room).trimEnd()}\n\n*（本条消息内容超过本次字数预算，已截断；请提高 maxChars 或分开阅读。）*\n\n`
      shownCount = 1
      truncatedByChars = true
      nextStart = index + 1 <= totalMessages ? index + 1 : null
    } else {
      truncatedByChars = true
      nextStart = index
    }
    break
  }
  if (shownCount === messages.length && !truncatedByChars && startIndex + shownCount - 1 >= totalMessages) nextStart = null
  else if (nextStart === null) nextStart = startIndex + shownCount <= totalMessages ? startIndex + shownCount : null
  const shownEnd = startIndex + shownCount - 1
  const footer = nextStart === null
    ? `---\n\n*已显示全部 ${totalMessages} 条消息${truncatedByChars ? '（最后一条因字数预算被截断）' : ''}。只读快照，内容以 DeepSeek 网页端为准。*\n`
    : `---\n\n*已显示消息 #${startIndex}–#${shownEnd} / 共 ${totalMessages} 条${truncatedByChars ? '（受字数预算限制）' : ''}。继续读取请使用 start=${nextStart}。*\n`
  return {
    markdown: `${header}${body}${footer}`,
    shownStart: startIndex,
    shownEnd,
    shownCount,
    nextStart,
    truncatedByChars,
  }
}

/** Strip thinking blocks from a Markdown string for a reader who hid them. */
export function stripThinkingMarkdown(markdown) {
  return String(markdown ?? '').replace(/\n?<details>\n<summary>思考过程<\/summary>[\s\S]*?<\/details>\n?/g, '\n')
}
