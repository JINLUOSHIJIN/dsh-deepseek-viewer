/**
 * Deterministic, extractive "conclusion card" builder. It makes no LLM calls:
 * it reads the assistant's own conclusion sections, cue sentences, bullet
 * points and action items, cites message positions, and stays honest when an
 * answer contains no explicit conclusion. A DSH/Aurabot agent can then use the
 * brief and the full text as inputs to its own higher-level synthesis.
 */

const STRONG_HEADING = /(结论|总结|小结|综上|最终|答案|核心结论|conclusion|summary|tl;?dr|takeaway|bottom\s*line)/i
const WEAK_HEADING = /(要点|建议|结果|key\s*points?|recommend|next\s*steps?)/i
const ACTION_SECTION = /(建议|下一步|行动|待办|注意|风险|todo|action|next\s*steps?|recommend)/i
const CONCLUSION_CUE = /(结论|综上|总之|总的来说|简而言之|换句话说|由此可见|可以得出|核心在于|关键是|最重要的是|最终建议|因此|所以|in\s+conclusion|to\s+sum\s+up|overall|ultimately|in\s+short|bottom\s+line|takeaway)/i
const ACTION_HINT = /(建议|推荐|下一步|待办|行动|需要|应该|务必|可以先|可以尝试|尝试|避免|注意|不妨|最好|todo|action|next\s+step|recommend|should|must|avoid)/i
const LIST_ITEM = /^\s*(?:[-*+•]\s+|\d{1,3}[.)、]\s+)(.*)$/u
const HEADING_LINE = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/u
const FENCE_LINE = /^\s*(```|~~~)/

function truncate(text, max) {
  const value = String(text ?? '').trim()
  if (value.length <= max) return value
  const cut = value.slice(0, Math.max(1, max - 1))
  const boundary = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'), cut.lastIndexOf('. '), cut.lastIndexOf('，'))
  if (boundary > cut.length * 0.6) return `${cut.slice(0, boundary + 1).trimEnd()}…`
  return `${cut.trimEnd()}…`
}

/** Markdown → readable plain text for concise, copyable summaries. */
export function plainText(value) {
  let text = String(value ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
  text = text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^\s{0,3}(?:#{1,6}|>+|[-*+]\s|\d{1,3}[.)、]\s)\s*/gm, '')
  return text.replace(/\s+/g, ' ').trim()
}

function stripCodeBlocks(text) {
  return String(text ?? '')
    .replace(/```[\s\S]*?```/g, '\n')
    .replace(/~~~[\s\S]*?~~~/g, '\n')
}

function parseSections(answer) {
  const lines = String(answer ?? '').split(/\r?\n/)
  const sections = [{ heading: '', level: 0, lines: [] }]
  let inCode = false
  let fence = ''
  for (const line of lines) {
    const fenceMatch = FENCE_LINE.exec(line)
    if (fenceMatch) {
      if (!inCode) {
        inCode = true
        fence = fenceMatch[1]
      } else if (line.trim().startsWith(fence)) {
        inCode = false
        fence = ''
      }
      sections[sections.length - 1].lines.push(line)
      continue
    }
    if (!inCode) {
      const heading = HEADING_LINE.exec(line)
      if (heading) {
        sections.push({ heading: plainText(heading[2]), level: heading[1].length, lines: [] })
        continue
      }
    }
    sections[sections.length - 1].lines.push(line)
  }
  return sections
}

function listItems(lines) {
  const items = []
  let inCode = false
  let fence = ''
  for (const line of lines) {
    const fenceMatch = FENCE_LINE.exec(line)
    if (fenceMatch) {
      if (!inCode) {
        inCode = true
        fence = fenceMatch[1]
      } else if (line.trim().startsWith(fence)) {
        inCode = false
        fence = ''
      }
      continue
    }
    if (inCode) continue
    const match = LIST_ITEM.exec(line)
    if (!match) continue
    const item = plainText(match[1])
    if (item.length >= 4) items.push(item)
  }
  return items
}

function proseLines(lines) {
  const prose = []
  let inCode = false
  let fence = ''
  for (const line of lines) {
    const fenceMatch = FENCE_LINE.exec(line)
    if (fenceMatch) {
      if (!inCode) {
        inCode = true
        fence = fenceMatch[1]
      } else if (line.trim().startsWith(fence)) {
        inCode = false
        fence = ''
      }
      prose.push('')
      continue
    }
    if (inCode) continue
    if (HEADING_LINE.test(line)) {
      // A heading introduces its section; it must not be concatenated with the
      // first paragraph beneath it ("总结 每天..." was exactly this bug).
      prose.push('')
      continue
    }
    if (LIST_ITEM.test(line) || /^\s*\|.*\|\s*$/.test(line) || /^\s*[-:| ]{4,}$/.test(line)) {
      prose.push('')
      continue
    }
    prose.push(line)
  }
  return prose.join('\n')
}

function splitSentences(prose) {
  return String(prose ?? '')
    .replace(/\r/g, '')
    .split(/(?<=[。！？!?；;])\s*/u)
    .flatMap((part) => part.split(/(?<=[.!?])\s+(?=[A-Z0-9“"'(])/u))
    .map((part) => plainText(part))
    .filter((part) => part.length >= 6)
}

function joinWithin(items, max) {
  let output = ''
  for (const raw of items) {
    const item = String(raw ?? '').trim()
    if (item === '') continue
    const separator = output === '' || /[。！？；;.!?]$/.test(output) ? '' : '；'
    const next = output === '' ? item : `${output}${separator}${item}`
    if (next.length > max) {
      if (output === '') return truncate(item, max)
      break
    }
    output = next
  }
  return output
}

function sectionContent(section) {
  const items = listItems(section.lines)
  if (items.length > 0) return joinWithin(items.slice(0, 4), 380)
  const sentences = splitSentences(proseLines(section.lines))
  if (sentences.length > 0) return joinWithin(sentences.slice(0, 2), 380)
  return truncate(plainText(section.lines.join('\n')), 380)
}

/** Remove a spoken label such as “结论：” from a cue sentence. */
function stripConclusionLabel(text) {
  return String(text ?? '')
    .replace(/^(?:结论|总结|综上(?:所述)?|总而言之|一句话结论|答案|最终结论|final answer|in conclusion|conclusion|summary|bottom line)\s*(?:是|为)?\s*[:：]\s*/i, '')
    .replace(/^(?:结论|总结)\s*(?:是|为)\s*/i, '')
    .trim()
}

function extractConclusion(answer) {
  const sections = parseSections(answer)
  const populated = sections.filter((section) => sectionContent(section) !== '')
  const strong = populated.filter((section) => STRONG_HEADING.test(section.heading))
  if (strong.length > 0) {
    const section = strong[strong.length - 1]
    return { text: sectionContent(section), source: 'heading', heading: section.heading }
  }
  const weak = populated.filter((section) => WEAK_HEADING.test(section.heading))
  if (weak.length > 0) {
    const section = weak[weak.length - 1]
    return { text: sectionContent(section), source: 'heading', heading: section.heading }
  }
  const prose = proseLines(String(answer ?? '').split(/\r?\n/))
  const sentences = splitSentences(prose)
  const cued = sentences.filter((sentence) => CONCLUSION_CUE.test(sentence))
  if (cued.length > 0) {
    return { text: stripConclusionLabel(joinWithin(cued.slice(-2), 380)), source: 'cue' }
  }
  const paragraphs = prose.split(/\n\s*\n/).map((part) => plainText(part)).filter((part) => part.length >= 10)
  if (paragraphs.length > 0) return { text: truncate(paragraphs[paragraphs.length - 1], 380), source: 'final-paragraph' }
  const fallback = splitSentences(prose)
  return fallback.length > 0
    ? { text: joinWithin(fallback.slice(0, 2), 380), source: 'fallback' }
    : { text: '', source: 'none' }
}

function dedupeKey(text) {
  return String(text).toLowerCase().replace(/[\s，。；：、,.!?！？;:'"“”‘’()（）\-—]/g, '')
}

function addUnique(target, seen, text, max = 240) {
  const item = truncate(plainText(text), max)
  if (item.length < 4) return false
  const key = dedupeKey(item)
  if (key === '' || seen.has(key)) return false
  seen.add(key)
  target.push(item)
  return true
}

function extractKeyPoints(answer, limit) {
  const sections = parseSections(answer)
  const conclusionItems = []
  const weakItems = []
  const otherItems = []
  for (const section of sections) {
    const items = listItems(section.lines)
    if (items.length === 0) continue
    if (STRONG_HEADING.test(section.heading)) conclusionItems.push(...items)
    else if (WEAK_HEADING.test(section.heading)) weakItems.push(...items)
    else otherItems.push(...items)
  }
  const seen = new Set()
  const points = []
  for (const item of [...conclusionItems, ...weakItems, ...otherItems]) {
    if (points.length >= limit) break
    addUnique(points, seen, item)
  }
  if (points.length < limit) {
    const prose = proseLines(String(answer ?? '').split(/\r?\n/))
    const sentences = splitSentences(prose)
    const cued = sentences.filter((sentence) => CONCLUSION_CUE.test(sentence) || ACTION_HINT.test(sentence))
    for (const sentence of [...cued, ...sentences]) {
      if (points.length >= limit) break
      addUnique(points, seen, sentence)
    }
  }
  return points.slice(0, limit)
}

function extractActionItems(answer, limit) {
  if (limit <= 0) return []
  const sections = parseSections(answer)
  const preferred = []
  const others = []
  for (const section of sections) {
    const items = listItems(section.lines)
    if (items.length === 0) continue
    if (ACTION_SECTION.test(section.heading)) preferred.push(...items)
    else if (ACTION_HINT.test(section.heading)) preferred.push(...items)
    else others.push(...items)
  }
  const prose = proseLines(String(answer ?? '').split(/\r?\n/))
  const sentences = splitSentences(prose).filter((sentence) => ACTION_HINT.test(sentence))
  const seen = new Set()
  const actions = []
  const candidates = [
    ...preferred,
    ...sentences,
    ...others.filter((item) => ACTION_HINT.test(item)),
  ]
  for (const candidate of candidates) {
    if (actions.length >= limit) break
    addUnique(actions, seen, candidate, 200)
  }
  return actions
}

function toInt(value, fallback, min, max) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function questionText(message) {
  const text = plainText(message.text)
  return text === '' ? '（无文字提问，可能只有附件）' : truncate(text, 180)
}

/**
 * @param {{id:string,title:string,updatedAt:number,url?:string}} conversation
 * @param {Array<{role:string,text:string,thinking?:string,incomplete?:boolean,id?:string}>} messages
 * @param {{maxPoints?:number,maxTurns?:number,includeActionItems?:boolean,now?:number}} [options]
 */
export function buildBrief(conversation, messages, options = {}) {
  const maxPoints = toInt(options.maxPoints, 6, 3, 12)
  const maxTurns = toInt(options.maxTurns, 6, 2, 12)
  const includeActionItems = options.includeActionItems !== false
  const rawTurns = []
  let current = null
  messages.forEach((message, index) => {
    if (message.role === 'user') {
      current = {
        question: questionText(message),
        questionMessageIndex: index,
        answerParts: [],
        answerMessageIndex: null,
        answerIds: [],
      }
      rawTurns.push(current)
      return
    }
    if (message.role !== 'assistant') return
    if (current === null) {
      current = {
        question: '（无前置提问）',
        questionMessageIndex: null,
        answerParts: [],
        answerMessageIndex: null,
        answerIds: [],
      }
      rawTurns.push(current)
    }
    if (message.text.trim() !== '' || (message.thinking ?? '').trim() !== '') {
      current.answerParts.push(message.text)
      if (current.answerMessageIndex === null) current.answerMessageIndex = index
      current.answerIds.push(message.id ?? null)
    }
  })

  const analysed = rawTurns.map((turn, index) => {
    const answer = turn.answerParts.join('\n\n').trim()
    const hasAnswer = answer.length > 0
    const conclusion = hasAnswer ? extractConclusion(answer) : { text: '', source: 'none' }
    const conclusionKey = dedupeKey(conclusion.text)
    const keyPoints = hasAnswer
      ? extractKeyPoints(answer, Math.min(5, maxPoints)).filter((point) => {
          const pointKey = dedupeKey(point)
          if (conclusionKey.length < 10) return true
          return pointKey !== conclusionKey && !(pointKey.length > 16 && (pointKey.includes(conclusionKey) || conclusionKey.includes(pointKey)))
        })
      : []
    const actionItems = hasAnswer && includeActionItems
      ? extractActionItems(answer, 4).filter((action) => {
          const actionKey = dedupeKey(action)
          if (conclusionKey.length < 10) return true
          return actionKey !== conclusionKey && !(actionKey.length > 16 && (actionKey.includes(conclusionKey) || conclusionKey.includes(actionKey)))
        })
      : []
    return {
      index: index + 1,
      question: turn.question,
      questionMessageIndex: turn.questionMessageIndex === null ? null : turn.questionMessageIndex + 1,
      answerMessageIndex: turn.answerMessageIndex === null ? null : turn.answerMessageIndex + 1,
      answerMessageIds: turn.answerIds,
      hasAnswer,
      conclusion: conclusion.text,
      conclusionSource: conclusion.source,
      keyPoints,
      actionItems,
    }
  })

  const answered = analysed.filter((turn) => turn.hasAnswer)
  const recent = [...answered].reverse()
  const seenActions = new Set()
  const actionItems = []
  if (includeActionItems) {
    for (const turn of recent) {
      for (const action of turn.actionItems) {
        if (actionItems.length >= 5) break
        addUnique(actionItems, seenActions, action, 200)
      }
      if (actionItems.length >= 5) break
    }
  }
  // Action items already have their own section. Do not repeat the same lines
  // under “Key points” — a single-turn answer would otherwise show the same
  // bullets twice, and a multi-turn card repeats most of its own content.
  const actionKeys = new Set(recent.flatMap((turn) => turn.actionItems).map(dedupeKey))
  const seenPoints = new Set()
  const keyPoints = []
  for (const turn of recent) {
    for (const point of turn.keyPoints) {
      if (keyPoints.length >= maxPoints) break
      if (includeActionItems && actionKeys.has(dedupeKey(point))) continue
      addUnique(keyPoints, seenPoints, point, 240)
    }
    if (keyPoints.length >= maxPoints) break
  }

  const last = answered.length > 0 ? answered[answered.length - 1] : null
  const firstQuestion = analysed.find((turn) => !turn.question.startsWith('（'))?.question
  const headline = firstQuestion ? `关于「${truncate(firstQuestion, 46)}」` : conversation.title
  const shownTurns = analysed.slice(-maxTurns)
  const omittedTurns = analysed.length - shownTurns.length

  return {
    version: 1,
    generatedAt: options.now ?? Date.now(),
    conversation: {
      id: conversation.id,
      title: conversation.title,
      updatedAt: conversation.updatedAt,
      url: conversation.url ?? `https://chat.deepseek.com/a/chat/s/${conversation.id}`,
    },
    headline,
    conclusion: {
      text: last?.conclusion ?? '',
      source: last?.conclusionSource ?? 'none',
      messageIndex: last?.answerMessageIndex ?? null,
    },
    keyPoints,
    actionItems,
    turns: shownTurns,
    stats: {
      totalMessages: messages.length,
      userTurns: analysed.length,
      answeredTurns: answered.length,
      assistantMessages: messages.filter((message) => message.role === 'assistant').length,
      omittedTurns,
    },
  }
}

/**
 * Copy/export-ready Markdown. It stays self-contained and cites message numbers
 * so a reader can jump back to the original conversation.
 */
export function briefToMarkdown(brief) {
  const lines = []
  const conversation = brief.conversation
  lines.push(`# 结论卡：${conversation.title}`)
  lines.push('')
  lines.push(`> 来源：${conversation.url}  `)
  lines.push(`> ${brief.stats.userTurns} 轮问答 · ${brief.stats.assistantMessages} 条回复 · 本次提炼 ${brief.stats.omittedTurns > 0 ? `展示最近 ${brief.turns.length} 轮（另有 ${brief.stats.omittedTurns} 轮较早问答未展开）` : '全部问答'}`)
  lines.push('')
  lines.push('## 一句话结论')
  lines.push('')
  if (brief.conclusion.text !== '') {
    lines.push(brief.conclusion.text)
    if (brief.conclusion.messageIndex !== null) lines.push(`\n*依据：消息 #${brief.conclusion.messageIndex}*`)
  } else {
    lines.push('这段对话中没有可提炼的助手回复或明确结论。可读取完整对话后由 DSH / Aurabot 进一步分析。')
  }
  lines.push('')
  if (brief.keyPoints.length > 0) {
    lines.push('## 核心要点')
    lines.push('')
    for (const point of brief.keyPoints) lines.push(`- ${point}`)
    lines.push('')
  }
  if (brief.actionItems.length > 0) {
    lines.push('## 下一步 / 待办')
    lines.push('')
    for (const item of brief.actionItems) lines.push(`- [ ] ${item}`)
    lines.push('')
  }
  if (brief.turns.length > 0) {
    lines.push('## 问答脉络')
    lines.push('')
    for (const turn of brief.turns) {
      lines.push(`### ${turn.index}. ${turn.question}`)
      const ref = turn.questionMessageIndex === null ? '' : `（提问 消息 #${turn.questionMessageIndex}）`
      if (ref) lines.push(`*${ref}*`)
      lines.push('')
      if (turn.hasAnswer) {
        if (turn.conclusion !== '') lines.push(`**结论：** ${turn.conclusion}`)
        else lines.push('**结论：** 该轮没有可直接摘录的结论句，请查看原文。')
        if (turn.keyPoints.length > 0) {
          lines.push('')
          for (const point of turn.keyPoints) lines.push(`- ${point}`)
        }
        if (turn.actionItems.length > 0) {
          lines.push('')
          lines.push('**可执行项：**')
          for (const action of turn.actionItems) lines.push(`- ${action}`)
        }
      } else {
        lines.push('*这一轮在网页端没有完成的助手回答。*')
      }
      lines.push('')
    }
    if (brief.stats.omittedTurns > 0) {
      lines.push(`*较早的 ${brief.stats.omittedTurns} 轮未展开；调高设置中的「问答脉络条数」可显示更多。*`)
      lines.push('')
    }
  }
  lines.push('---')
  lines.push('*由 dsh-deepseek-viewer 在本地按原文结构提取，未调用额外模型；仅供参考，请以完整原文为准。*')
  lines.push('')
  return lines.join('\n')
}
