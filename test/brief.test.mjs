import test from 'node:test'
import assert from 'node:assert/strict'
import { buildBrief, briefToMarkdown, plainText } from '../lib/brief.js'
import { formatConversationMarkdown, stripThinkingMarkdown } from '../lib/format.js'

const conversation = { id: 'abc', title: '部署方案', updatedAt: 1700000000000, url: 'https://chat.deepseek.com/a/chat/s/abc' }

function msg(role, text, thinking = '') {
  return { id: `${role}-${Math.random()}`, role, text, thinking, createdAt: 1700000000000, incomplete: false }
}

test('buildBrief picks explicit conclusion, key points and actions with message indexes', () => {
  const messages = [
    msg('user', '我们应该怎么部署这个服务？'),
    msg('assistant', [
      '## 方案对比',
      '- 方案 A：单机部署，成本低但不可扩展',
      '- 方案 B：容器集群，成本高但可扩展',
      '',
      '## 结论',
      '对于当前流量，建议先用单机部署，等日活超过 1 万再迁移到容器集群。',
      '',
      '## 下一步',
      '- 先在测试环境验证单机部署',
      '- 设置监控告警阈值',
    ].join('\n')),
    msg('user', '那备份怎么做？'),
    msg('assistant', '## 总结\n每天凌晨做一次全量备份，并保留最近 14 天。\n\n## 建议\n- 备份文件加密后存到异地\n- 每季度演练一次恢复'),
  ]
  const brief = buildBrief(conversation, messages, { maxPoints: 6, maxTurns: 6, includeActionItems: true, now: 123 })
  assert.equal(brief.conclusion.text, '每天凌晨做一次全量备份，并保留最近 14 天。')
  assert.equal(brief.conclusion.messageIndex, 4)
  assert.equal(brief.turns.length, 2)
  assert.equal(brief.turns[0].conclusionSource, 'heading')
  assert.ok(brief.keyPoints.length >= 2)
  assert.ok(brief.keyPoints.every((point) => !brief.actionItems.includes(point)), 'actions are not repeated as key points')
  assert.ok(!brief.keyPoints.some((p) => p.includes('保留最近 14 天')), 'the conclusion is not repeated as a key point')
  assert.ok(brief.actionItems.some((p) => p.includes('备份文件加密')))
  assert.ok(brief.actionItems.some((p) => p.includes('测试环境验证')))
  const markdown = briefToMarkdown(brief)
  assert.match(markdown, /# 结论卡：部署方案/)
  assert.match(markdown, /## 问答脉络/)
  assert.match(markdown, /消息 #4/)
  assert.match(markdown, /提问 消息 #3/)
  assert.doesNotMatch(brief.keyPoints.join('\n'), /总结 每天/)
  assert.doesNotMatch(brief.actionItems.join('\n'), /方案对比 结论/)
})

test('buildBrief falls back to cue sentences and final paragraph without fabricating', () => {
  const messages = [
    msg('user', '这个报错怎么办？'),
    msg('assistant', '先检查配置。原因可能是端口被占用。\n\n因此，把端口改成 8090 并重启服务即可解决。'),
  ]
  const brief = buildBrief(conversation, messages, { maxPoints: 4, maxTurns: 4 })
  assert.equal(brief.conclusion.source, 'cue')
  assert.match(brief.conclusion.text, /8090/)
  assert.ok(brief.keyPoints.length > 0)

  const empty = buildBrief(conversation, [msg('user', '在吗')], {})
  assert.equal(empty.conclusion.text, '')
  assert.equal(empty.stats.answeredTurns, 0)
  assert.match(briefToMarkdown(empty), /没有可提炼/)
})

test('plainText strips markdown and code for concise summaries', () => {
  assert.equal(plainText('## 结论\n**要点**：见 [文档](https://example.com) `x=1`\n```js\nconst a=1\n```'), '结论 要点：见 文档 x=1')
})

test('formatConversationMarkdown includes thinking conditionally and reports continuation', () => {
  const long = msg('assistant', 'x'.repeat(900))
  const messages = [msg('user', 'hello', '', 1), { ...long, thinking: 'secret reasoning' }]
  const withThinking = formatConversationMarkdown(conversation, messages, { includeThinking: true, startIndex: 1, totalMessages: 2, maxChars: 5000 })
  assert.match(withThinking.markdown, /<summary>思考过程<\/summary>/)
  assert.match(withThinking.markdown, /secret reasoning/)
  const without = stripThinkingMarkdown(withThinking.markdown)
  assert.doesNotMatch(without, /secret reasoning/)
  assert.match(without, /## DeepSeek · 消息 #2/)

  const bounded = formatConversationMarkdown(conversation, messages, { includeThinking: false, startIndex: 1, totalMessages: 2, maxChars: 700 })
  assert.equal(bounded.truncatedByChars, true)
  assert.ok(bounded.nextStart !== null || bounded.markdown.includes('已截断'))
})
