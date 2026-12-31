/* DeepSeek Viewer — browser half. Plain ESM factory, no Harness Client imports. */
window.__ModuleLoader__.load({
  id: 'dsh-deepseek-viewer',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const ROUTE = '/__deepseek-viewer'
    const NS = 'deepseekViewer'
    const PANEL_ID = 'deepseek-viewer'
    const TOKEN_SNIPPET = 'copy(JSON.parse(localStorage.userToken).value)'
    const DEFAULT_PREFS = {
      showThinking: false,
      density: 'comfortable',
      briefPoints: 6,
      briefTurns: 6,
      includeActionItems: true,
      autoBrief: true,
    }

    const zh = {
      'nav.title': 'DeepSeek 对话',
      'app.title': 'DeepSeek 对话',
      'app.subtitle': '只读 · 提取你网页里的对话与结论',
      'boot.loading': '正在读取插件状态…',
      'boot.errorTitle': '插件状态读取失败',
      'role.you': '你',
      'role.assistant': 'DeepSeek',
      'status.connected': '已连接',
      'status.loading': '正在连接',
      'status.error': '连接异常',
      'status.unconfigured': '未连接',
      'action.refresh': '刷新',
      'action.settings': '设置',
      'action.retry': '重试',
      'action.close': '关闭',
      'action.cancel': '取消',
      'action.save': '保存设置',
      'action.saving': '正在保存…',
      'action.copy': '复制',
      'action.copied': '已复制',
      'action.copyAll': '复制全文',
      'action.copyMessage': '复制这条消息',
      'action.copyBrief': '复制结论卡',
      'action.export': '导出',
      'action.exportCurrentMd': '当前会话 · Markdown',
      'action.exportCurrentJson': '当前会话 · JSON',
      'action.exportAllMd': '全部会话 · Markdown（含结论卡）',
      'action.exportAllJson': '全部会话 · JSON（含结论卡）',
      'action.exportBrief': '导出结论卡 (.md)',
      'action.copyScript': '复制获取脚本',
      'action.connect': '连接并验证',
      'action.connecting': '正在验证令牌…',
      'action.updateToken': '验证并更新令牌',
      'action.updatingToken': '正在验证…',
      'action.clearToken': '断开连接',
      'action.confirmClear': '再次点击确认断开',
      'action.extract': '提炼结论',
      'action.retryBrief': '重新提炼',
      'action.clearCache': '清除缓存',
      'action.openChat': '打开 chat.deepseek.com',
      'action.openOriginal': '打开原对话',
      'action.backToList': '会话列表',
      'action.toggleBrief': '结论卡',
      'action.showThinking': '显示思考过程',
      'action.hideThinking': '隐藏思考过程',
      'action.retryContent': '重试全文检索',
      'action.backToTitle': '返回标题搜索',
      'action.connectNow': '更新令牌',
      'action.selectFirst': '打开最近会话',
      'toast.copied': '已复制到剪贴板',
      'toast.copyFailed': '复制失败，请手动选择文本复制',
      'toast.scriptCopied': '获取脚本已复制；到 chat.deepseek.com 的 Console 粘贴运行即可',
      'toast.connected': '已连接 DeepSeek 网页账号',
      'toast.tokenCleared': '已断开连接并清除缓存',
      'toast.cacheCleared': '缓存已清除',
      'toast.prefsSaved': '设置已保存',
      'toast.exported': '导出完成',
      'toast.exportedWithSkips': '导出完成，但有 {n} 个会话读取失败',
      'toast.exportFailed': '导出失败：{message}',
      'toast.briefCopied': '结论卡已复制',
      'toast.messageCopied': '这条消息已复制',
      'onboard.eyebrow': 'DEEPSEEK 对话提取',
      'onboard.title': '把你的 DeepSeek 对话，带进 DSH 慢慢读',
      'onboard.lead': '连接一次 chat.deepseek.com 的网页登录态，之后就能在 DSH 里按标题找、按正文搜、一键提炼结论，并导出干净的 Markdown 或 JSON。Aurabot 与 DSH 也能通过工具读取同一份内容。',
      'onboard.step1.title': '在浏览器登录 DeepSeek',
      'onboard.step1.body': '打开 chat.deepseek.com 并登录你自己的账号。插件不会索要密码；登录成功后不必一直开着这个页面。',
      'onboard.loginReady': '登录完成后回到这里，点击“连接并验证”完成同步。',
      'onboard.step2.title': '复制登录令牌',
      'onboard.step2.body': '在该页面按 F12（笔记本可试 Fn+F12）打开开发者工具 → Console，粘贴下面这行并回车。若 Console 首次阻止粘贴，先输入 allow pasting 回车，再粘贴。脚本只把 userToken 复制到剪贴板，不会上传。',
      'onboard.step2.alt': '如果 copy 不可用：运行 JSON.parse(localStorage.userToken).value 后手动复制输出；也可在 Application → Local Storage → chat.deepseek.com 中复制 userToken 的 value。',
      'onboard.step3.title': '粘贴令牌并验证',
      'onboard.step3.body': '直接粘贴令牌，或粘贴整个 {"value":"…"} 字符串；插件会自动取出 value。验证通过后才会保存。',
      'onboard.tokenLabel': 'DeepSeek 网页 userToken',
      'onboard.tokenRequired': '请先粘贴 userToken。',
      'onboard.tokenPlaceholder': '在这里粘贴 userToken，或 {"value":"…"}',
      'onboard.showToken': '显示令牌',
      'onboard.hideToken': '隐藏令牌',
      'onboard.privacyTitle': '令牌与数据怎么处理',
      'onboard.privacy1': '令牌等同于网页登录态，只保存在本机 DSH 凭据库（{ref}），不会写进插件目录、聊天记录、浏览器缓存或工具返回值。',
      'onboard.privacy2': '插件只读：只向 chat.deepseek.com 请求会话列表与历史消息，不会发消息、删除对话或修改账号。',
      'onboard.privacy3': '这是非官方网页接口，可能随 DeepSeek 改版而失效；被撤销的令牌需重新获取。对话不落盘，只有偏好设置保存在 DSH 缓存目录。',
      'onboard.expired': '之前的令牌已失效，请重新获取并粘贴。',
      'onboard.writable': '凭据库当前不可写，请检查 DSH 凭据服务；若凭据来自环境变量，可直接使用。',
      'search.placeholder': '搜索标题，回车可搜全文',
      'search.aria': '搜索 DeepSeek 会话',
      'search.clear': '清空搜索',
      'search.contentButton': '在正文中搜索「{q}」',
      'search.searching': '正在全文检索…',
      'search.resultsTitle': '全文结果',
      'search.resultsMeta': '「{q}」· {n} 处命中 · 扫描 {scanned}/{total} 个会话',
      'search.noHits': '没有找到包含「{q}」的正文内容。',
      'search.truncated': '只扫描了最近 {scanned} / {total} 个会话，调大 maxScan 可搜索更早的对话。',
      'search.failed': '有 {n} 个会话读取失败，未计入结果。',
      'search.titleHit': '标题',
      'search.messageHit': '消息 #{n}',
      'list.title': '会话',
      'list.count': '{n} 个会话',
      'list.countFiltered': '标题命中 {matched} / 共 {total} 个',
      'list.loading': '正在读取会话列表…',
      'list.emptyTitle': '还没有可读的会话',
      'list.emptyBody': '在 chat.deepseek.com 里聊过天之后，回来点“刷新”。',
      'list.emptyFiltered': '没有标题包含「{q}」的会话',
      'list.emptyFilteredHint': '可以按回车搜索正文，或换一个词。',
      'list.noTitle': '未命名对话',
      'list.moreHint': '网页接口只返回最近 {n} 个会话，更早的对话暂不可见。',
      'list.errorTitle': '会话列表读取失败',
      'list.mobileClose': '收起会话列表',
      'reader.loading': '正在读取对话…',
      'reader.errorTitle': '这段对话暂时读不出来',
      'reader.noSelectionTitle': '选一个会话开始阅读',
      'reader.noSelectionHint': '左侧是最近的 DeepSeek 网页对话；搜索标题或正文，找到你在找的那一段。',
      'reader.authTitle': '需要更新 DeepSeek 网页令牌',
      'reader.authBody': '令牌可能已过期，或你已在浏览器退出登录。更新令牌后即可继续阅读，已缓存的内容不会上传。',
      'reader.thinking': '思考过程',
      'reader.thinkingChars': '{n} 字',
      'reader.incomplete': '网页端未完成',
      'reader.emptyMessage': '这条消息在网页端没有可显示的文本内容。',
      'reader.endNote': '已显示全部 {n} 条消息 · 只读快照，内容以 DeepSeek 网页端为准',
      'reader.emptyConversation': '这个会话在网页端没有可读取的消息。',
      'reader.meta': '更新于 {time} · {n} 条消息',
      'reader.localTime': '本地时间',
      'reader.copyAllHint': '包含当前显示偏好；隐藏思考过程时，导出也会省略它。',
      'brief.title': '结论卡',
      'brief.badge': '本地提炼',
      'brief.loading': '正在梳理结论与要点…',
      'brief.errorTitle': '结论卡生成失败',
      'brief.disabledTitle': '还没有提炼',
      'brief.disabledBody': '当前设置关闭了自动提炼。点下面的按钮，从这段话里提取结论、要点和待办。',
      'brief.oneLine': '一句话结论',
      'brief.basis': '依据：消息 #{n}',
      'brief.basisJump': '跳到这条回复',
      'brief.keyPoints': '核心要点',
      'brief.actions': '下一步 / 待办',
      'brief.qa': '问答脉络',
      'brief.omitted': '较早的 {n} 轮未展开；在设置里调高“问答脉络条数”可显示更多。',
      'brief.answerMissing': '这一轮在网页端没有完成的助手回答。',
      'brief.noConclusion': '没有摘录到明确的结论句；点开原文，或让 DSH / Aurabot 直接阅读后分析。',
      'brief.noAnswer': '这段对话里还没有助手回复，暂时没有可提炼的结论。',
      'brief.footnote': '按原文结构抽取，未调用额外模型；仅供参考，重要决策请回看原文。',
      'brief.stats': '{turns} 轮问答 · {answers} 条回复',
      'brief.locate': '定位到提问',
      'brief.retry': '重试提炼',
      'brief.disclosure': '这里只展示最近 {shown} 轮，共 {total} 轮。',
      'brief.noPoints': '这段回答以正文为主，没有可单列的要点。',
      'settings.title': 'DeepSeek 对话设置',
      'settings.subtitle': '连接、阅读与提炼偏好；不修改 DeepSeek 账号内容。',
      'settings.connection': '连接',
      'settings.reading': '阅读',
      'settings.brief': '结论卡',
      'settings.cache': '缓存与数据',
      'settings.tokenConnected': '已配置令牌',
      'settings.tokenDisconnected': '尚未配置令牌',
      'settings.anonymousMode': '匿名模式（不使用令牌）',
      'settings.tokenSourceEnv': '当前令牌来自环境变量；保存新令牌后可覆盖它。',
      'settings.tokenSourceStored': '令牌保存在本机 DSH 凭据库（{ref}）。',
      'settings.tokenSourceUnknown': '令牌由 DSH 凭据服务提供（引用名：{ref}）。',
      'settings.tokenReadonly': '凭据库当前不可写。',
      'settings.updateTokenHint': '粘贴新的 userToken（支持 {"value":"…"}）；验证通过后才会替换旧令牌。',
      'settings.tokenPlaceholder': '新的 userToken',
      'settings.clearTokenConfirm': '确认断开并清除令牌？',
      'settings.clearTokenHint': '断开后缓存立即清空；如果令牌来自环境变量，清除后仍会从环境变量读取。',
      'settings.showThinking': '默认显示思考过程',
      'settings.showThinkingHint': '打开后，对话中的 THINK 段落会在每条回复里显示；也可在阅读页临时切换。',
      'settings.density': '阅读密度',
      'settings.densityComfortable': '舒适（默认）',
      'settings.densityCompact': '紧凑（一屏看更多）',
      'settings.briefPoints': '核心要点条数',
      'settings.briefPointsHint': '结论卡里最多列出多少条核心要点（3–12）。',
      'settings.briefTurns': '问答脉络条数',
      'settings.briefTurnsHint': '最多展开最近多少轮问答（2–12）。',
      'settings.includeActions': '提炼下一步 / 待办',
      'settings.includeActionsHint': '从“建议、下一步、注意”等段落中抽取可执行项。',
      'settings.autoBrief': '选中会话后自动提炼结论',
      'settings.autoBriefHint': '关闭后，结论卡区域会出现“提炼结论”按钮，按需触发。',
      'settings.cacheInfo': '缓存只存在 Host 内存，不落盘。读取会话时不会重复请求网页端；修改配置中的 cacheTtlMs 可调整有效期（当前 {ttl} 秒）。',
      'settings.cacheSessions': '已缓存会话目录 {n} 个',
      'settings.cacheMessages': '已缓存对话正文 {n} 个',
      'settings.clearCacheHint': '清除内存缓存不会断开连接，也不会改变 DeepSeek 账号里的任何内容。',
      'settings.readOnlyNote': '安全：插件对 DeepSeek 只做读取；令牌和对话正文都不会出现在工具返回值或页面源码之外。',
      'settings.securityNote': '这是非官方网页 API。DeepSeek 改版时可能失效；令牌会过期。插件不发送、不删除、不修改网页对话。',
      'settings.saved': '设置已保存',
      'settings.unsaved': '有未保存的修改',
      'settings.close': '关闭设置',
      'settings.tokenStatus': '令牌状态',
      'settings.envNote': '当前配置：每页最多 {page} 个会话，单次最多 {max} 个，请求超时 {timeout} 秒。修改高级参数请编辑插件配置（cordis.patch.yml）。',
      'error.TOKEN_INVALID': 'DeepSeek 网页令牌无效或已过期。请重新获取 userToken 并更新。',
      'error.NOT_CONFIGURED': '尚未连接 DeepSeek 网页账号。请粘贴 userToken 完成连接。',
      'error.RATE_LIMITED': 'DeepSeek 网页端请求过于频繁，请稍等片刻再试。',
      'error.TIMEOUT': '连接 DeepSeek 超时，请检查网络后重试。',
      'error.NETWORK': '无法连接 DeepSeek 网页端，请检查网络、代理或防火墙。',
      'error.UPSTREAM': 'DeepSeek 网页端暂时返回异常，请稍后重试。',
      'error.BAD_RESPONSE': 'DeepSeek 返回了无法识别的内容，网页接口可能已变更。',
      'error.API_ERROR': 'DeepSeek 网页端返回业务错误，请稍后重试。',
      'error.RESPONSE_TOO_LARGE': '这个对话太大，超过插件单次读取上限；可提高配置中的 maxResponseBytes 或缩小范围。',
      'error.CONVERSATION_TOO_LONG': '这个对话太长，超过单次全文读取上限；可提高 maxHistoryChars，或用工具分段读取。',
      'error.CREDENTIALS_UNAVAILABLE': 'DSH 凭据服务不可用，暂时无法读取或保存令牌。',
      'error.CREDENTIALS_WRITE_FAILED': '写入 DSH 凭据库失败，请检查凭据配置后重试。',
      'error.PREFERENCES_WRITE_FAILED': '保存阅读偏好失败，请检查 DSH 缓存目录权限。',
      'error.FORBIDDEN': '只能从本机 DSH 页面访问这个接口。',
      'error.INTERNAL': '插件内部出错，请稍后重试。',
      'error.generic': '操作失败，请稍后重试。',
      'export.progress': '正在导出 {done}/{total}：{title}',
      'export.preparing': '正在准备导出…',
      'export.skip': '（读取失败，已跳过：{message}）',
      'export.noSessions': '没有可导出的会话',
      'export.mdTitle': 'DeepSeek 网页对话全量导出',
      'export.mdMeta': '导出时间：{time} · 共 {n} 个会话 · 来源：chat.deepseek.com（只读快照）',
      'export.toc': '目录',
      'export.conclusionSuffix': '结论卡',
      'export.currentSuffix': '对话全文',
      'group.pinned': '置顶',
      'group.unfiled': '未分类',
      'group.others': '其他会话',
      'group.all': '全部会话',
      'group.collapse': '收起分组',
      'group.expand': '展开分组',
      'action.classify': '分类 / 置顶',
      'action.classifyShort': '分类',
      'action.manageCategories': '管理分类',
      'classify.title': '分类与置顶',
      'classify.subtitle': '为「{title}」选择分类。分类与置顶保存在本机，只影响本插件展示，不改 DeepSeek 网页。',
      'classify.pin': '置顶优先',
      'classify.pinHint': '置顶会话始终显示在最上方；取消只影响本插件。',
      'classify.upstreamPin': '原站置顶',
      'classify.currentCategory': '选择分类',
      'classify.unclassified': '未分类（不归入分类）',
      'classify.newCategory': '新建分类并归入（支持多级，如 工作/DSH）',
      'classify.newCategoryPlaceholder': '新分类路径，如 工作/DSH插件',
      'classify.newCategoryHint': '输入新路径后保存会自动创建并归入；已有分类可直接在上方选择。',
      'classify.save': '保存分类',
      'classify.saving': '保存中…',
      'classify.saved': '分类与置顶已保存',
      'classify.manage': '管理分类…',
      'classify.pinnedBadgeUpstream': '原站置顶',
      'classify.pinnedBadgeLocal': '我的置顶',
      'classify.categoryLabel': '分类：{path}',
      'pin.tagUpstream': '原站',
      'pin.tagLocal': '我的',
      'categories.title': '管理分类',
      'categories.subtitle': '支持最多 4 级（如 工作/DSH/插件）。删除分类会把其下会话移回未分类；置顶状态不受影响。',
      'categories.newPlaceholder': '新分类路径，如 工作/DSH',
      'categories.create': '新建分类',
      'categories.empty': '还没有分类。先新建一个，例如「工作」或「学习/英语」。',
      'categories.addChild': '添加子分类',
      'categories.rename': '重命名',
      'categories.renameSave': '保存名称',
      'categories.renamePlaceholder': '新的分类路径',
      'categories.delete': '删除',
      'categories.confirmDelete': '确认删除分类及子分类？',
      'categories.deleteHint': '删除后，其下会话回到未分类；置顶状态不受影响。',
      'categories.closedHint': '分类会随会话保存在本机数据目录。',
      'categories.created': '分类已创建',
      'categories.deleted': '分类已删除，相关会话已移回未分类',
      'categories.renamed': '分类已重命名',
      'error.LIBRARY_WRITE_FAILED': '无法保存分类/置顶到 DSH 数据目录，请检查权限。',
      'time.justNow': '刚刚',
      'time.minutesAgo': '{n} 分钟前',
      'time.hoursAgo': '{n} 小时前',
      'time.daysAgo': '{n} 天前',
      'time.yesterday': '昨天',
      'time.unknown': '时间未知',
      'common.never': '尚未',
      'common.retry': '重试',
      'common.loading': '加载中…',
    }

    const en = {
      'nav.title': 'DeepSeek chat',
      'app.title': 'DeepSeek chat',
      'app.subtitle': 'Read-only · extract conversations and conclusions from the web',
      'boot.loading': 'Reading plugin status…',
      'boot.errorTitle': 'Could not read plugin status',
      'role.you': 'You',
      'role.assistant': 'DeepSeek',
      'status.connected': 'Connected',
      'status.loading': 'Connecting',
      'status.error': 'Connection issue',
      'status.unconfigured': 'Not connected',
      'action.refresh': 'Refresh',
      'action.settings': 'Settings',
      'action.retry': 'Retry',
      'action.close': 'Close',
      'action.cancel': 'Cancel',
      'action.save': 'Save settings',
      'action.saving': 'Saving…',
      'action.copy': 'Copy',
      'action.copied': 'Copied',
      'action.copyAll': 'Copy all',
      'action.copyMessage': 'Copy this message',
      'action.copyBrief': 'Copy conclusion card',
      'action.export': 'Export',
      'action.exportCurrentMd': 'This conversation · Markdown',
      'action.exportCurrentJson': 'This conversation · JSON',
      'action.exportAllMd': 'All conversations · Markdown (with cards)',
      'action.exportAllJson': 'All conversations · JSON (with cards)',
      'action.exportBrief': 'Export card (.md)',
      'action.copyScript': 'Copy snippet',
      'action.connect': 'Connect and verify',
      'action.connecting': 'Verifying token…',
      'action.updateToken': 'Verify and update token',
      'action.updatingToken': 'Verifying…',
      'action.clearToken': 'Disconnect',
      'action.confirmClear': 'Click again to disconnect',
      'action.extract': 'Extract conclusions',
      'action.retryBrief': 'Rebuild card',
      'action.clearCache': 'Clear cache',
      'action.openChat': 'Open chat.deepseek.com',
      'action.openOriginal': 'Open original',
      'action.backToList': 'Conversations',
      'action.toggleBrief': 'Conclusion card',
      'action.showThinking': 'Show thinking',
      'action.hideThinking': 'Hide thinking',
      'action.retryContent': 'Retry full-text search',
      'action.backToTitle': 'Back to title search',
      'action.connectNow': 'Update token',
      'action.selectFirst': 'Open latest conversation',
      'toast.copied': 'Copied to clipboard',
      'toast.copyFailed': 'Copy failed — select the text and copy manually',
      'toast.scriptCopied': 'Snippet copied. Run it in the chat.deepseek.com console',
      'toast.connected': 'Connected to your DeepSeek web account',
      'toast.tokenCleared': 'Disconnected and cache cleared',
      'toast.cacheCleared': 'Cache cleared',
      'toast.prefsSaved': 'Settings saved',
      'toast.exported': 'Export complete',
      'toast.exportedWithSkips': 'Export complete; {n} conversation(s) could not be read',
      'toast.exportFailed': 'Export failed: {message}',
      'toast.briefCopied': 'Conclusion card copied',
      'toast.messageCopied': 'Message copied',
      'onboard.eyebrow': 'DEEPSEEK CHAT EXTRACTION',
      'onboard.title': 'Bring your DeepSeek chats into DSH and read them properly',
      'onboard.lead': 'Connect once with your chat.deepseek.com login, then find conversations by title, search message text, extract a conclusion card, and export clean Markdown or JSON. Aurabot and DSH read the same content through tools.',
      'onboard.step1.title': 'Sign in to DeepSeek in your browser',
      'onboard.step1.body': 'Open chat.deepseek.com and sign in to your own account. The plugin never asks for your password, and the tab does not need to stay open after you copy the token.',
      'onboard.loginReady': 'After signing in, return here and select “Connect and verify” to finish syncing.',
      'onboard.step2.title': 'Copy your login token',
      'onboard.step2.body': 'Press F12 (try Fn+F12 on some laptops) → Console on that page, paste the line below and press Enter. If the console blocks pasting at first, type allow pasting and press Enter first. It only copies userToken to the clipboard and uploads nothing.',
      'onboard.step2.alt': 'If copy is unavailable: run JSON.parse(localStorage.userToken).value and copy the output; or use Application → Local Storage → chat.deepseek.com and copy the value of userToken.',
      'onboard.step3.title': 'Paste the token and verify',
      'onboard.step3.body': 'Paste the token, or the whole {"value":"…"} string; the plugin extracts value automatically. Nothing is saved until verification succeeds.',
      'onboard.tokenLabel': 'DeepSeek web userToken',
      'onboard.tokenRequired': 'Paste a userToken first.',
      'onboard.tokenPlaceholder': 'Paste userToken or {"value":"…"} here',
      'onboard.showToken': 'Show token',
      'onboard.hideToken': 'Hide token',
      'onboard.privacyTitle': 'How your token and data are handled',
      'onboard.privacy1': 'The token is a login credential. It is stored only in the local DSH credential store ({ref}) — never in plugin files, chat logs, browser storage, or tool results.',
      'onboard.privacy2': 'Read-only: the plugin requests the conversation list and message history from chat.deepseek.com. It never sends, deletes or edits conversations.',
      'onboard.privacy3': 'This is an unofficial web API and may change when DeepSeek updates its site. Revoked tokens must be replaced. Conversations are not written to disk; only preferences live in the DSH cache directory.',
      'onboard.expired': 'Your previous token has expired. Fetch a fresh one and paste it below.',
      'onboard.writable': 'The credential store is not writable right now. Check the DSH credentials service; a token supplied by an environment variable still works.',
      'search.placeholder': 'Search titles; Enter searches message text',
      'search.aria': 'Search DeepSeek conversations',
      'search.clear': 'Clear search',
      'search.contentButton': 'Search message text for “{q}”',
      'search.searching': 'Searching message text…',
      'search.resultsTitle': 'Full-text results',
      'search.resultsMeta': '“{q}” · {n} hit(s) · scanned {scanned}/{total} conversations',
      'search.noHits': 'No message text contains “{q}”.',
      'search.truncated': 'Only the most recent {scanned} of {total} conversations were scanned. Increase maxScan to search older chats.',
      'search.failed': '{n} conversation(s) could not be read and were excluded.',
      'search.titleHit': 'Title',
      'search.messageHit': 'Message #{n}',
      'list.title': 'Conversations',
      'list.count': '{n} conversation(s)',
      'list.countFiltered': '{matched} title match(es) / {total} total',
      'list.loading': 'Loading conversations…',
      'list.emptyTitle': 'Nothing to read yet',
      'list.emptyBody': 'After you chat on chat.deepseek.com, come back and press Refresh.',
      'list.emptyFiltered': 'No title contains “{q}”',
      'list.emptyFilteredHint': 'Press Enter to search message text, or try another word.',
      'list.noTitle': 'Untitled conversation',
      'list.moreHint': 'The web API returns only the latest {n} conversations; older chats are not visible here yet.',
      'list.errorTitle': 'Could not load conversations',
      'list.mobileClose': 'Close conversation list',
      'reader.loading': 'Loading conversation…',
      'reader.errorTitle': 'This conversation could not be read',
      'reader.noSelectionTitle': 'Pick a conversation to start reading',
      'reader.noSelectionHint': 'Recent DeepSeek web chats are on the left. Search titles or message text to find the one you need.',
      'reader.authTitle': 'Update your DeepSeek web token',
      'reader.authBody': 'The token may have expired, or you signed out in the browser. Update it to keep reading; cached content is never uploaded.',
      'reader.thinking': 'Thinking process',
      'reader.thinkingChars': '{n} chars',
      'reader.incomplete': 'Incomplete on the web',
      'reader.emptyMessage': 'This message has no displayable text on the web.',
      'reader.endNote': 'All {n} message(s) shown · read-only snapshot; the DeepSeek web app is authoritative',
      'reader.emptyConversation': 'This conversation has no readable messages on the web.',
      'reader.meta': 'Updated {time} · {n} message(s)',
      'reader.localTime': 'Local time',
      'reader.copyAllHint': 'Exports follow the current display preference; thinking is omitted while hidden.',
      'brief.title': 'Conclusion card',
      'brief.badge': 'Local extraction',
      'brief.loading': 'Distilling conclusions and key points…',
      'brief.errorTitle': 'Could not build the conclusion card',
      'brief.disabledTitle': 'Not built yet',
      'brief.disabledBody': 'Auto extraction is off in settings. Press the button to pull conclusions, key points and actions from this conversation.',
      'brief.oneLine': 'Bottom line',
      'brief.basis': 'Based on message #{n}',
      'brief.basisJump': 'Jump to this answer',
      'brief.keyPoints': 'Key points',
      'brief.actions': 'Next steps / actions',
      'brief.qa': 'Question–answer trail',
      'brief.omitted': '{n} earlier turn(s) are folded. Increase “Question–answer turns” in settings to show more.',
      'brief.answerMissing': 'This turn has no finished assistant reply on the web.',
      'brief.noConclusion': 'No explicit conclusion sentence was found. Open the original, or ask DSH / Aurabot to read and analyse it.',
      'brief.noAnswer': 'There is no assistant reply in this conversation yet, so there is nothing to distil.',
      'brief.footnote': 'Extracted from the original structure without extra model calls. For important decisions, check the full text.',
      'brief.stats': '{turns} turn(s) · {answers} reply(ies)',
      'brief.locate': 'Jump to question',
      'brief.retry': 'Rebuild',
      'brief.disclosure': 'Showing the latest {shown} of {total} turns.',
      'brief.noPoints': 'This answer is mostly prose; there are no separate bullet points.',
      'settings.title': 'DeepSeek chat settings',
      'settings.subtitle': 'Connection, reading and extraction preferences. Never changes your DeepSeek account.',
      'settings.connection': 'Connection',
      'settings.reading': 'Reading',
      'settings.brief': 'Conclusion card',
      'settings.cache': 'Cache & data',
      'settings.tokenConnected': 'Token configured',
      'settings.tokenDisconnected': 'No token configured',
      'settings.anonymousMode': 'Anonymous mode (no token)',
      'settings.tokenSourceEnv': 'The current token comes from an environment variable; saving a new token overrides it.',
      'settings.tokenSourceStored': 'Stored in the local DSH credential store ({ref}).',
      'settings.tokenSourceUnknown': 'Supplied by the DSH credentials service (ref: {ref}).',
      'settings.tokenReadonly': 'The credential store is not writable.',
      'settings.updateTokenHint': 'Paste a new userToken (or {"value":"…"}). The old token is replaced only after verification.',
      'settings.tokenPlaceholder': 'New userToken',
      'settings.clearTokenConfirm': 'Confirm disconnect and remove token?',
      'settings.clearTokenHint': 'Disconnecting clears the cache immediately. If the token comes from an environment variable, it remains available from there.',
      'settings.showThinking': 'Show thinking by default',
      'settings.showThinkingHint': 'Shows THINK segments inside each reply. You can also toggle this temporarily in the reader.',
      'settings.density': 'Reading density',
      'settings.densityComfortable': 'Comfortable (default)',
      'settings.densityCompact': 'Compact (more on one screen)',
      'settings.briefPoints': 'Key points',
      'settings.briefPointsHint': 'Maximum key points in the conclusion card (3–12).',
      'settings.briefTurns': 'Question–answer turns',
      'settings.briefTurnsHint': 'How many recent Q&A turns to expand (2–12).',
      'settings.includeActions': 'Extract next steps / actions',
      'settings.includeActionsHint': 'Pulls action items from sections such as recommendations, next steps and cautions.',
      'settings.autoBrief': 'Build the card automatically on selection',
      'settings.autoBriefHint': 'When off, the card panel offers an “Extract conclusions” button instead.',
      'settings.cacheInfo': 'Cache lives in Host memory only and is never written to disk. It avoids repeat web requests; change cacheTtlMs in config to tune freshness (currently {ttl}s).',
      'settings.cacheSessions': '{n} conversation(s) in directory cache',
      'settings.cacheMessages': '{n} conversation(s) in message cache',
      'settings.clearCacheHint': 'Clearing the cache keeps you connected and never touches your DeepSeek account.',
      'settings.readOnlyNote': 'Safety: the plugin only reads from DeepSeek. Tokens and conversation text never appear in tool results or the page source.',
      'settings.securityNote': 'Unofficial web API: it may break when DeepSeek updates, and tokens expire. The plugin never sends, deletes or edits web chats.',
      'settings.saved': 'Settings saved',
      'settings.unsaved': 'Unsaved changes',
      'settings.close': 'Close settings',
      'settings.tokenStatus': 'Token status',
      'settings.envNote': 'Current config: up to {page} sessions per page, {max} max, {timeout}s request timeout. Edit the plugin config (cordis.patch.yml) for advanced parameters.',
      'error.TOKEN_INVALID': 'Your DeepSeek web token is invalid or expired. Fetch a fresh userToken and update it.',
      'error.NOT_CONFIGURED': 'No DeepSeek web account is connected yet. Paste a userToken to connect.',
      'error.RATE_LIMITED': 'DeepSeek is rate-limiting requests. Please wait a moment and try again.',
      'error.TIMEOUT': 'The request to DeepSeek timed out. Check your network and retry.',
      'error.NETWORK': 'Cannot reach chat.deepseek.com. Check your network, proxy or firewall.',
      'error.UPSTREAM': 'DeepSeek returned an unexpected response. Please try again later.',
      'error.BAD_RESPONSE': 'DeepSeek returned data this plugin cannot recognise; the web API may have changed.',
      'error.API_ERROR': 'DeepSeek returned a business error. Please try again later.',
      'error.RESPONSE_TOO_LARGE': 'This conversation is larger than the single-read limit. Raise maxResponseBytes or read a smaller range.',
      'error.CONVERSATION_TOO_LONG': 'This conversation is too long for a full single read. Raise maxHistoryChars or use paginated tool reads.',
      'error.CREDENTIALS_UNAVAILABLE': 'The DSH credential service is unavailable; token access is not possible right now.',
      'error.CREDENTIALS_WRITE_FAILED': 'Could not write to the DSH credential store. Check the credentials configuration.',
      'error.PREFERENCES_WRITE_FAILED': 'Could not save reading preferences. Check permission on the DSH cache directory.',
      'error.FORBIDDEN': 'This endpoint is available only from the local DSH page.',
      'error.INTERNAL': 'The plugin hit an internal error. Please try again later.',
      'error.generic': 'The operation failed. Please try again.',
      'export.progress': 'Exporting {done}/{total}: {title}',
      'export.preparing': 'Preparing export…',
      'export.skip': '(Read failed; skipped: {message})',
      'export.noSessions': 'There are no conversations to export',
      'export.mdTitle': 'DeepSeek web conversations — full export',
      'export.mdMeta': 'Exported {time} · {n} conversation(s) · Source: chat.deepseek.com (read-only snapshot)',
      'export.toc': 'Contents',
      'export.conclusionSuffix': 'Conclusion card',
      'export.currentSuffix': 'Full conversation',
      'group.pinned': 'Pinned',
      'group.unfiled': 'Unfiled',
      'group.others': 'Other conversations',
      'group.all': 'All conversations',
      'group.collapse': 'Collapse group',
      'group.expand': 'Expand group',
      'action.classify': 'Classify / pin',
      'action.classifyShort': 'Classify',
      'action.manageCategories': 'Manage categories',
      'classify.title': 'Classify & pin',
      'classify.subtitle': 'Choose a category for “{title}”. Categories and pins are stored locally and only affect this plugin view — never the DeepSeek website.',
      'classify.pin': 'Pin to top',
      'classify.pinHint': 'Pinned conversations always appear first; unpinning here only affects this plugin.',
      'classify.upstreamPin': 'Pinned on DeepSeek',
      'classify.currentCategory': 'Choose a category',
      'classify.unclassified': 'Unfiled (no category)',
      'classify.newCategory': 'Create a category and assign (multi-level, e.g. Work/DSH)',
      'classify.newCategoryPlaceholder': 'New category path, e.g. Work/DSH',
      'classify.newCategoryHint': 'Saving a new path creates it and assigns this chat; pick an existing category above if you prefer.',
      'classify.save': 'Save classification',
      'classify.saving': 'Saving…',
      'classify.saved': 'Classification and pin saved',
      'classify.manage': 'Manage categories…',
      'classify.pinnedBadgeUpstream': 'Pinned on DeepSeek',
      'classify.pinnedBadgeLocal': 'Saved pin',
      'classify.categoryLabel': 'Category: {path}',
      'pin.tagUpstream': 'DeepSeek',
      'pin.tagLocal': 'Mine',
      'categories.title': 'Manage categories',
      'categories.subtitle': 'Up to 4 levels (e.g. Work/DSH/Plugins). Deleting a category moves its conversations back to Unfiled; pins are unaffected.',
      'categories.newPlaceholder': 'New category path, e.g. Work/DSH',
      'categories.create': 'Add category',
      'categories.empty': 'No categories yet. Create one, for example “Work” or “Study/English”.',
      'categories.addChild': 'Add child',
      'categories.rename': 'Rename',
      'categories.renameSave': 'Save name',
      'categories.renamePlaceholder': 'New category path',
      'categories.delete': 'Delete',
      'categories.confirmDelete': 'Delete category and children?',
      'categories.deleteHint': 'Conversations under them return to Unfiled; pins stay unchanged.',
      'categories.closedHint': 'Categories are saved with conversations in the local data directory.',
      'categories.created': 'Category created',
      'categories.deleted': 'Category deleted; affected conversations are back in Unfiled',
      'categories.renamed': 'Category renamed',
      'error.LIBRARY_WRITE_FAILED': 'Could not save categories/pins to the DSH data directory. Check permissions.',
      'time.justNow': 'just now',
      'time.minutesAgo': '{n} min ago',
      'time.hoursAgo': '{n} h ago',
      'time.daysAgo': '{n} d ago',
      'time.yesterday': 'Yesterday',
      'time.unknown': 'Unknown time',
      'common.never': 'Never',
      'common.retry': 'Retry',
      'common.loading': 'Loading…',
    }

    const ICONS = {
      search: [['circle', { cx: 7, cy: 7, r: 4.4 }], ['path', { d: 'M10.4 10.4 14 14' }]],
      close: [['path', { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9' }]],
      refresh: [['path', { d: 'M13.2 6.2A5.5 5.5 0 1 0 13.5 9' }], ['path', { d: 'M13.2 2.8v3.5H9.7' }]],
      settings: [['path', { d: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11' }], ['circle', { cx: 5.5, cy: 4.5, r: 1.3, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 10.5, cy: 8, r: 1.3, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 6.5, cy: 11.5, r: 1.3, fill: 'currentColor', stroke: 'none' }]],
      copy: [['rect', { x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.6 }], ['path', { d: 'M10.5 5.5V4.2A1.7 1.7 0 0 0 8.8 2.5H4.2A1.7 1.7 0 0 0 2.5 4.2v4.6a1.7 1.7 0 0 0 1.7 1.7h1.3' }]],
      download: [['path', { d: 'M8 2.5v7.2M5.3 7.3 8 10l2.7-2.7' }], ['path', { d: 'M2.8 11.2v1.3c0 .6.5 1 1 1h8.4c.5 0 1-.4 1-1v-1.3' }]],
      check: [['path', { d: 'M3 8.4l3.1 3.1L13 4.5' }]],
      chevronDown: [['path', { d: 'M4 6l4 4 4-4' }]],
      chevronRight: [['path', { d: 'M6 4l4 4-4 4' }]],
      arrowLeft: [['path', { d: 'M13 8H3M6.8 4.2 3 8l3.8 3.8' }]],
      spark: [['path', { d: 'M8 1.8l1.45 4.1L13.5 7.4l-4.05 1.5L8 13l-1.45-4.1L2.5 7.4l4.05-1.5L8 1.8z' }]],
      book: [['path', { d: 'M2.5 3.2c1.9-.5 3.7-.2 5.5.9 1.8-1.1 3.6-1.4 5.5-.9v8.9c-1.9-.4-3.7-.1-5.5 1-1.8-1.1-3.6-1.4-5.5-1V3.2z' }], ['path', { d: 'M8 4.1v9' }]],
      alert: [['path', { d: 'M8 2.2 14 12.7H2L8 2.2z' }], ['path', { d: 'M8 6.2v3.2' }], ['circle', { cx: 8, cy: 11.1, r: .45, fill: 'currentColor', stroke: 'none' }]],
      info: [['circle', { cx: 8, cy: 8, r: 5.8 }], ['path', { d: 'M8 7.3v3.5' }], ['circle', { cx: 8, cy: 5.1, r: .55, fill: 'currentColor', stroke: 'none' }]],
      external: [['path', { d: 'M9.2 2.5h4.3v4.3M13.5 2.5 7.2 8.8' }], ['path', { d: 'M12 9.2v3.2c0 .6-.5 1.1-1.1 1.1H3.6c-.6 0-1.1-.5-1.1-1.1V5.1c0-.6.5-1.1 1.1-1.1h3.2' }]],
      key: [['circle', { cx: 5.4, cy: 8, r: 2.9 }], ['path', { d: 'M8.3 8h5.4M11.8 8v2.2M13.7 8v1.6' }]],
      trash: [['path', { d: 'M2.8 4.5h10.4M6 4.5V2.8h4v1.7M4.2 4.5l.6 8.5c0 .6.5 1 1 1h4.4c.5 0 1-.4 1-1l.6-8.5' }]],
      list: [['path', { d: 'M5.5 3.5h8M5.5 8h8M5.5 12.5h8' }], ['circle', { cx: 2.6, cy: 3.5, r: .8, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 2.6, cy: 8, r: .8, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 2.6, cy: 12.5, r: .8, fill: 'currentColor', stroke: 'none' }]],
      eye: [['path', { d: 'M1.6 8s2.4-4.2 6.4-4.2S14.4 8 14.4 8s-2.4 4.2-6.4 4.2S1.6 8 1.6 8z' }], ['circle', { cx: 8, cy: 8, r: 1.9 }]],
      eyeOff: [['path', { d: 'M2 2l12 12' }], ['path', { d: 'M6.4 4.2A7 7 0 0 1 8 4c4 0 6.4 4 6.4 4a12 12 0 0 1-2 2.5M10.6 11.5A6.8 6.8 0 0 1 8 12c-4 0-6.4-4-6.4-4a12 12 0 0 1 2.6-3' }]],
      shield: [['path', { d: 'M8 1.8 13 3.7v3.9c0 3-2 5.6-5 6.6-3-1-5-3.6-5-6.6V3.7L8 1.8z' }], ['path', { d: 'M5.7 7.8 7.3 9.4l3-3.1' }]],
      clock: [['circle', { cx: 8, cy: 8, r: 5.8 }], ['path', { d: 'M8 4.6V8l2.3 1.6' }]],
      chat: [['path', { d: 'M2.5 3.3h11v7.2H7.2L4 13v-2.5H2.5V3.3z' }], ['path', { d: 'M5.2 6.2h5.6M5.2 8.1h3.4' }]],
      save: [['path', { d: 'M2.5 2.8h9l2 2v8.4h-11V2.8z' }], ['path', { d: 'M5 2.8v3.4h5V2.8M4.8 13.2V9.3h6.4v3.9' }]],
      plus: [['path', { d: 'M8 3v10M3 8h10' }]],
      dot: [['circle', { cx: 8, cy: 8, r: 3.2, fill: 'currentColor', stroke: 'none' }]],
      pin: [['path', { d: 'M9.3 2.3l4.4 4.4-2 .8-2.3 2.3.3 2.6-1.1 1.1-4.1-4.1 1.1-1.1 2.6.3 2.3-2.3.8-2z' }], ['path', { d: 'M6.7 9.5 2.8 13.4' }]],
      folder: [['path', { d: 'M2.2 4.1h4.1l1.2 1.5h6.3v6.6H2.2V4.1z' }]],
      pencil: [['path', { d: 'M10.8 2.8l2.4 2.4-7.3 7.3-3 .6.6-3 7.3-7.3z' }]],
    }

    function Icon({ name, size = 16, className = '' }) {
      const shapes = ICONS[name] ?? ICONS.dot
      return h('svg', {
        className: `dsv-icon ${className}`.trim(), width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.55, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false,
      }, shapes.map(([tag, props], index) => h(tag, { key: index, ...props })))
    }

    /** Original viewer mark: a chat bubble holding a small insight star. */
    function ViewerLogo({ size = 20, active = false }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, focusable: false, className: 'dsv-logo' },
        h('path', { d: 'M4.2 5.2h15.6a1.7 1.7 0 0 1 1.7 1.7v8.3a1.7 1.7 0 0 1-1.7 1.7H10l-4.8 3.5v-3.5H4.2a1.7 1.7 0 0 1-1.7-1.7V6.9a1.7 1.7 0 0 1 1.7-1.7z', stroke: 'currentColor', strokeWidth: active ? 1.9 : 1.65, strokeLinejoin: 'round' }),
        h('path', { d: 'M12 7.5l1.2 3.1 3.1 1.2-3.1 1.2L12 16.1l-1.2-3.1-3.1-1.2 3.1-1.2L12 7.5z', fill: 'currentColor', opacity: active ? 1 : .82 }))
    }

    async function api(path, body) {
      let response
      try {
        response = await fetch(`${ROUTE}${path}`, body === undefined ? {
          method: 'GET', headers: { accept: 'application/json' }, cache: 'no-store',
        } : {
          method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, cache: 'no-store', body: JSON.stringify(body),
        })
      } catch {
        const error = new Error('network')
        error.code = 'NETWORK'
        throw error
      }
      let json = null
      try { json = await response.json() } catch { /* handled below */ }
      if (!response.ok || json === null || json.ok !== true) {
        const error = new Error(json?.error?.message ?? `HTTP ${response.status}`)
        error.code = json?.error?.code ?? (response.status === 403 ? 'FORBIDDEN' : 'INTERNAL')
        error.details = json?.error?.details
        error.status = response.status
        throw error
      }
      return json
    }

    function localeIdOf(ctx) {
      try {
        const snapshot = ctx.locale.getLocale?.() ?? ctx.locale.getSnapshot?.()
        const raw = typeof snapshot === 'string' ? snapshot : snapshot?.locale ?? snapshot?.current ?? snapshot?.id ?? snapshot?.preference
        if (typeof raw === 'string' && raw !== '') return raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
      } catch { /* fall through */ }
      const lang = (typeof document !== 'undefined' && document.documentElement.lang) || (typeof navigator !== 'undefined' && navigator.language) || 'zh'
      return String(lang).toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    const KNOWN_ERROR_CODES = new Set([
      'TOKEN_INVALID', 'NOT_CONFIGURED', 'RATE_LIMITED', 'TIMEOUT', 'NETWORK', 'UPSTREAM', 'BAD_RESPONSE',
      'API_ERROR', 'RESPONSE_TOO_LARGE', 'CONVERSATION_TOO_LONG', 'CREDENTIALS_UNAVAILABLE',
      'CREDENTIALS_WRITE_FAILED', 'PREFERENCES_WRITE_FAILED', 'LIBRARY_WRITE_FAILED', 'FORBIDDEN', 'INTERNAL',
    ])

    function errorText(error, t) {
      // Business errors carry useful, already-redacted diagnostics from the
      // Host (e.g. “代码 1：illegal count”). Prefer that over a generic phrase.
      if (error?.code === 'API_ERROR' && typeof error.message === 'string' && error.message !== '') return error.message
      if (error?.code && KNOWN_ERROR_CODES.has(error.code)) return t(`error.${error.code}`)
      if (typeof error?.message === 'string' && error.message !== '') return error.message
      return t('error.generic')
    }

    function localeTag(localeId) { return localeId === 'zh' ? 'zh-CN' : 'en-US' }

    function formatFullTime(ms, localeId) {
      if (!Number.isFinite(ms) || ms <= 0) return ''
      try {
        return new Intl.DateTimeFormat(localeTag(localeId), { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms))
      } catch { return '' }
    }

    function formatRelative(ms, localeId, t) {
      if (!Number.isFinite(ms) || ms <= 0) return t('time.unknown')
      const now = Date.now()
      const delta = now - ms
      if (delta < 0) return formatFullTime(ms, localeId)
      if (delta < 60 * 1000) return t('time.justNow')
      if (delta < 60 * 60 * 1000) return t('time.minutesAgo', { n: Math.floor(delta / 60000) })
      if (delta < 24 * 60 * 60 * 1000) return t('time.hoursAgo', { n: Math.floor(delta / 3600000) })
      if (delta < 48 * 60 * 60 * 1000) return t('time.yesterday')
      if (delta < 7 * 24 * 60 * 60 * 1000) return t('time.daysAgo', { n: Math.floor(delta / 86400000) })
      try {
        const date = new Date(ms)
        const sameYear = date.getFullYear() === new Date().getFullYear()
        return new Intl.DateTimeFormat(localeTag(localeId), sameYear ? { month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
      } catch { return formatFullTime(ms, localeId) }
    }

    function safeFilename(title, suffix) {
      const base = String(title || 'deepseek').replace(/[\\/:*?"<>|\u0000-\u001F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'deepseek'
      return `${base}${suffix ? `-${suffix}` : ''}`
    }

    function dateStamp() {
      const date = new Date()
      const pad = (value) => String(value).padStart(2, '0')
      return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
    }

    async function copyText(text) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch { /* fall through to the legacy path */ }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.top = '-1000px'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand('copy')
        area.remove()
        return ok
      } catch { return false }
    }

    function downloadFile(filename, content, mime) {
      const blob = new Blob([content], { type: `${mime};charset=utf-8` })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      anchor.style.display = 'none'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
    }

    function stripThinking(markdown) {
      return String(markdown ?? '').replace(/\n?<details>\n<summary>思考过程<\/summary>[\s\S]*?<\/details>\n?/g, '\n')
    }

    // ---------- safe lightweight Markdown ----------
    const INLINE_PATTERN = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\([^)\s]+\))|(\*[^*\n]+\*)/g

    function inlineNodes(text, keyPrefix = 'i') {
      const source = String(text ?? '')
      const nodes = []
      let last = 0
      let match
      let index = 0
      // Each call owns its RegExp state. A shared /g regex would have its
      // lastIndex reset by the recursive calls for bold/link/italic content,
      // making the outer loop re-scan from zero and freeze the page.
      const pattern = new RegExp(INLINE_PATTERN.source, 'g')
      while ((match = pattern.exec(source)) !== null) {
        if (match.index > last) nodes.push(source.slice(last, match.index))
        const token = match[0]
        if (token.startsWith('`')) {
          nodes.push(h('code', { key: `${keyPrefix}-${index}`, className: 'dsv-md-inline-code' }, token.slice(1, -1)))
        } else if (token.startsWith('**')) {
          nodes.push(h('strong', { key: `${keyPrefix}-${index}` }, inlineNodes(token.slice(2, -2), `${keyPrefix}-${index}-b`)))
        } else if (token.startsWith('[')) {
          const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token)
          const label = link ? link[1] : token
          const url = link ? link[2] : ''
          if (/^(https?:\/\/|mailto:)/i.test(url)) {
            nodes.push(h('a', { key: `${keyPrefix}-${index}`, href: url, target: '_blank', rel: 'noopener noreferrer' }, inlineNodes(label, `${keyPrefix}-${index}-a`)))
          } else {
            nodes.push(label)
          }
        } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
          nodes.push(h('em', { key: `${keyPrefix}-${index}` }, inlineNodes(token.slice(1, -1), `${keyPrefix}-${index}-i`)))
        } else {
          nodes.push(token)
        }
        last = match.index + token.length
        index += 1
      }
      if (last < source.length) nodes.push(source.slice(last))
      return nodes.length === 0 ? [''] : nodes
    }

    function isTableSeparator(line) {
      return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line)
    }

    function splitTableRow(line) {
      return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
    }

    function Markdown({ text, className = '' }) {
      const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
      const blocks = []
      let i = 0
      let key = 0
      const push = (node) => { blocks.push(node); key += 1 }
      while (i < lines.length) {
        const line = lines[i]
        if (line.trim() === '') { i += 1; continue }
        const fence = /^\s*(```|~~~)\s*([A-Za-z0-9_+.-]*)\s*$/.exec(line)
        if (fence) {
          const marker = fence[1]
          const language = fence[2]
          const code = []
          i += 1
          while (i < lines.length && !lines[i].trim().startsWith(marker)) { code.push(lines[i]); i += 1 }
          i += 1
          push(h('div', { key: `b-${key}`, className: 'dsv-md-codeblock' },
            language ? h('div', { className: 'dsv-md-code-lang' }, language) : null,
            h('pre', null, h('code', { className: language ? `language-${language}` : undefined }, code.join('\n')))))
          continue
        }
        const heading = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line)
        if (heading) {
          const level = Math.min(6, Math.max(2, heading[1].length + 1))
          push(h(`h${level}`, { key: `b-${key}`, className: 'dsv-md-heading' }, inlineNodes(heading[2], `h-${key}`)))
          i += 1
          continue
        }
        if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
          push(h('hr', { key: `b-${key}`, className: 'dsv-md-hr' }))
          i += 1
          continue
        }
        if (/^\s{0,3}>/.test(line)) {
          const quote = []
          while (i < lines.length && /^\s{0,3}>/.test(lines[i])) { quote.push(lines[i].replace(/^\s{0,3}>\s?/, '')); i += 1 }
          push(h('blockquote', { key: `b-${key}`, className: 'dsv-md-quote' }, inlineNodes(quote.join(' '), `q-${key}`)))
          continue
        }
        if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
          const header = splitTableRow(line)
          i += 2
          const rows = []
          while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(splitTableRow(lines[i])); i += 1 }
          push(h('div', { key: `b-${key}`, className: 'dsv-md-table-wrap' },
            h('table', { className: 'dsv-md-table' },
              h('thead', null, h('tr', null, header.map((cell, c) => h('th', { key: c }, inlineNodes(cell, `th-${key}-${c}`))))),
              h('tbody', null, rows.map((row, r) => h('tr', { key: r }, row.map((cell, c) => h('td', { key: c }, inlineNodes(cell, `td-${key}-${r}-${c}`)))))))))
          continue
        }
        const unordered = /^\s*[-*+]\s+/.exec(line)
        const ordered = /^\s*(\d{1,3})[.)、]\s+/.exec(line)
        if (unordered || ordered) {
          const orderedList = Boolean(ordered)
          const items = []
          while (i < lines.length) {
            const match = orderedList ? /^\s*(\d{1,3})[.)、]\s+(.*)$/.exec(lines[i]) : /^\s*[-*+]\s+(.*)$/.exec(lines[i])
            if (!match) break
            const content = orderedList ? match[2] : match[1]
            const task = /^\[([ xX])\]\s+(.*)$/.exec(content)
            if (task) {
              items.push(h('li', { key: items.length, className: 'dsv-md-task' },
                h('input', { type: 'checkbox', checked: task[1].toLowerCase() === 'x', readOnly: true, tabIndex: -1, 'aria-hidden': true }),
                h('span', null, inlineNodes(task[2], `li-${key}-${items.length}`))))
            } else {
              items.push(h('li', { key: items.length }, inlineNodes(content, `li-${key}-${items.length}`)))
            }
            i += 1
          }
          push(h(orderedList ? 'ol' : 'ul', { key: `b-${key}`, className: 'dsv-md-list' }, items))
          continue
        }
        const paragraph = []
        while (i < lines.length && lines[i].trim() !== '' && !/^\s*(```|~~~)/.test(lines[i]) && !/^\s{0,3}#{1,6}\s+/.test(lines[i]) && !/^\s{0,3}>/.test(lines[i]) && !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d{1,3}[.)、]\s+/.test(lines[i]) && !/^\s*\|.*\|\s*$/.test(lines[i])) {
          paragraph.push(lines[i])
          i += 1
        }
        if (paragraph.length === 0) { i += 1; continue }
        const parts = []
        paragraph.forEach((part, index) => {
          if (index > 0) parts.push(h('br', { key: `br-${index}` }))
          parts.push(...inlineNodes(part, `p-${key}-${index}`))
        })
        push(h('p', { key: `b-${key}`, className: 'dsv-md-p' }, parts))
      }
      return h('div', { className: `dsv-md ${className}`.trim() }, blocks)
    }

    function Spinner({ size = 16, className = '' }) {
      return h('span', { className: `dsv-spinner ${className}`.trim(), style: { width: size, height: size }, 'aria-hidden': true })
    }

    function Switch({ checked, onChange, label, hint, disabled = false }) {
      return h('div', { className: 'dsv-setting-row' },
        h('div', { className: 'dsv-setting-copy' },
          h('div', { className: 'dsv-setting-label' }, label),
          hint ? h('div', { className: 'dsv-setting-hint' }, hint) : null),
        h('button', {
          type: 'button', role: 'switch', 'aria-checked': checked ? 'true' : 'false', 'aria-label': label,
          className: `dsv-switch${checked ? ' is-on' : ''}`, disabled, onClick: () => onChange(!checked),
        }, h('span', { className: 'dsv-switch-thumb' })))
    }

    function TokenForm({ t, onSuccess, autoFocus = false, compact = false }) {
      const [value, setValue] = useState('')
      const [visible, setVisible] = useState(false)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const inputRef = useRef(null)
      const mountedRef = useRef(true)
      useEffect(() => {
        mountedRef.current = true
        if (autoFocus) {
          const timer = setTimeout(() => { inputRef.current?.focus() }, 80)
          return () => { mountedRef.current = false; clearTimeout(timer) }
        }
        return () => { mountedRef.current = false }
      }, [autoFocus])
      const submit = async (event) => {
        event.preventDefault()
        if (busy) return
        const raw = value.trim()
        if (raw === '') { setError(t('onboard.tokenRequired')); inputRef.current?.focus(); return }
        setBusy(true)
        setError(null)
        try {
          const json = await api('/token', { token: raw })
          if (!mountedRef.current) return
          setValue('')
          setVisible(false)
          onSuccess(json.status)
        } catch (failure) {
          if (mountedRef.current) setError(errorText(failure, t))
        } finally {
          if (mountedRef.current) setBusy(false)
        }
      }
      return h('form', { className: `dsv-token-form${compact ? ' is-compact' : ''}`, onSubmit: submit, noValidate: true },
        h('label', { className: 'dsv-field-label', htmlFor: compact ? 'dsv-token-update' : 'dsv-token-onboard' }, t('onboard.tokenLabel')),
        h('div', { className: `dsv-token-input-row${error ? ' has-error' : ''}` },
          h('input', {
            id: compact ? 'dsv-token-update' : 'dsv-token-onboard',
            ref: inputRef, className: 'dsv-input dsv-token-input', type: visible ? 'text' : 'password',
            value, onChange: (event) => { setValue(event.target.value); if (error) setError(null) },
            placeholder: compact ? t('settings.tokenPlaceholder') : t('onboard.tokenPlaceholder'),
            autoComplete: 'off', autoCapitalize: 'off', autoCorrect: 'off', spellCheck: false,
            'aria-label': t('onboard.tokenLabel'), 'aria-invalid': error ? 'true' : 'false', disabled: busy,
          }),
          h('button', {
            type: 'button', className: 'dsv-icon-btn dsv-token-eye', onClick: () => setVisible((current) => !current),
            'aria-label': visible ? t('onboard.hideToken') : t('onboard.showToken'), title: visible ? t('onboard.hideToken') : t('onboard.showToken'),
          }, h(Icon, { name: visible ? 'eyeOff' : 'eye', size: 17 }))),
        error ? h('div', { className: 'dsv-form-error', role: 'alert' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, error)) : null,
        h('div', { className: 'dsv-form-actions' },
          h('button', { type: 'submit', className: 'dsv-btn is-primary', disabled: busy },
            busy ? h(Spinner, { size: 14 }) : h(Icon, { name: 'key', size: 15 }),
            h('span', null, busy ? (compact ? t('action.updatingToken') : t('action.connecting')) : (compact ? t('action.updateToken') : t('action.connect'))))))
    }

    function Onboarding({ t, status, onSuccess, onToast }) {
      const [copied, setCopied] = useState(false)
      const timerRef = useRef(null)
      const mountedRef = useRef(true)
      useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false; if (timerRef.current) clearTimeout(timerRef.current) }
      }, [])
      const copySnippet = async () => {
        const ok = await copyText(TOKEN_SNIPPET)
        if (!ok) { onToast(t('toast.copyFailed'), 'warn'); return }
        setCopied(true)
        onToast(t('toast.scriptCopied'))
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => { if (mountedRef.current) setCopied(false) }, 2200)
      }
      const credentialRef = status?.credentialRef ?? 'DEEPSEEK_WEB_TOKEN'
      return h('div', { className: 'dsv-scroll-page' },
        h('div', { className: 'dsv-onboard' },
          h('div', { className: 'dsv-onboard-hero' },
            h('div', { className: 'dsv-brand-tile is-large' }, h(ViewerLogo, { size: 30 })),
            h('div', null,
              h('div', { className: 'dsv-eyebrow' }, t('onboard.eyebrow')),
              h('h1', { className: 'dsv-onboard-title' }, t('onboard.title')),
              h('p', { className: 'dsv-onboard-lead' }, t('onboard.lead')))),
          h('div', { className: 'dsv-steps' },
            h('div', { className: 'dsv-step' },
              h('div', { className: 'dsv-step-num' }, '1'),
              h('div', { className: 'dsv-step-body' },
                h('h2', { className: 'dsv-step-title' }, t('onboard.step1.title')),
                h('p', { className: 'dsv-step-text' }, t('onboard.step1.body')),
                h('a', { className: 'dsv-inline-link', href: 'https://chat.deepseek.com', target: '_blank', rel: 'noopener noreferrer' },
                  h(Icon, { name: 'external', size: 14 }), h('span', null, t('action.openChat'))),
                h('p', { className: 'dsv-step-alt' }, t('onboard.loginReady')))),
            h('div', { className: 'dsv-step' },
              h('div', { className: 'dsv-step-num' }, '2'),
              h('div', { className: 'dsv-step-body' },
                h('h2', { className: 'dsv-step-title' }, t('onboard.step2.title')),
                h('p', { className: 'dsv-step-text' }, t('onboard.step2.body')),
                h('div', { className: 'dsv-snippet' },
                  h('code', null, TOKEN_SNIPPET),
                  h('button', { type: 'button', className: 'dsv-btn is-small', onClick: copySnippet },
                    h(Icon, { name: copied ? 'check' : 'copy', size: 14 }),
                    h('span', null, copied ? t('action.copied') : t('action.copyScript')))),
                h('p', { className: 'dsv-step-alt' }, t('onboard.step2.alt')))),
            h('div', { className: 'dsv-step' },
              h('div', { className: 'dsv-step-num' }, '3'),
              h('div', { className: 'dsv-step-body' },
                h('h2', { className: 'dsv-step-title' }, t('onboard.step3.title')),
                h('p', { className: 'dsv-step-text' }, t('onboard.step3.body')),
                h(TokenForm, { t, onSuccess, autoFocus: false })))),
          h('div', { className: 'dsv-privacy-card' },
            h('div', { className: 'dsv-privacy-head' }, h(Icon, { name: 'shield', size: 17 }), h('strong', null, t('onboard.privacyTitle'))),
            h('ul', { className: 'dsv-privacy-list' },
              h('li', null, t('onboard.privacy1', { ref: credentialRef })),
              h('li', null, t('onboard.privacy2')),
              h('li', null, t('onboard.privacy3'))),
            status?.token?.available === false || status?.token?.writable === false
              ? h('div', { className: 'dsv-inline-note is-warn' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, t('onboard.writable')))
              : null)))
    }

    const EMPTY_LIBRARY = Object.freeze({ version: 1, categories: [], assignments: {}, pins: {}, pinnedSessions: {} })

    function normalizeLibrary(value) {
      const source = value !== null && typeof value === 'object' ? value : {}
      return {
        version: 1,
        categories: Array.isArray(source.categories) ? source.categories : [],
        assignments: source.assignments !== null && typeof source.assignments === 'object' ? source.assignments : {},
        pins: source.pins !== null && typeof source.pins === 'object' ? source.pins : {},
        pinnedSessions: source.pinnedSessions !== null && typeof source.pinnedSessions === 'object' ? source.pinnedSessions : {},
      }
    }

    function sortedCategories(categories) {
      const order = new Map((categories || []).map((path, index) => [path, index]))
      return [...new Set(categories || [])].sort((left, right) => {
        const depth = left.split('/').length - right.split('/').length
        return depth !== 0 ? depth : (order.get(left) ?? 0) - (order.get(right) ?? 0)
      })
    }

    function flattenCategories(categories) {
      return sortedCategories(categories).map((path) => {
        const segments = path.split('/')
        return { path, name: segments[segments.length - 1], label: segments.join(' / '), depth: segments.length - 1, segments }
      })
    }

    function buildCategoryTree(categories) {
      const nodes = new Map()
      const roots = []
      for (const path of sortedCategories(categories)) {
        const segments = path.split('/')
        let prefix = ''
        let parent = null
        for (let index = 0; index < segments.length; index += 1) {
          prefix = index === 0 ? segments[0] : `${prefix}/${segments[index]}`
          let node = nodes.get(prefix)
          if (node === undefined) {
            node = { path: prefix, name: segments[index], depth: index, children: [] }
            nodes.set(prefix, node)
            if (parent === null) roots.push(node)
            else parent.children.push(node)
          }
          parent = node
        }
      }
      return roots
    }

    /**
     * Group the visible conversations for the left pane:
     *   Pinned (always first) → category groups in tree order → Unfiled / Other.
     * Pinned rows are shown once at the top even when they also carry a saved
     * category; the category chip stays visible on the row.
     */
    function buildConversationGroups(sessions, library, t) {
      const state = library || EMPTY_LIBRARY
      const pins = state.pins || {}
      const assignments = state.assignments || {}
      const categories = sortedCategories(state.categories || [])
      const categorySet = new Set(categories)
      const visible = sessions.filter((session) => !(session.fromSavedPin === true && pins[session.id] !== true))
      const ordered = [...visible].sort((left, right) => {
        const leftPinned = pins[left.id] === true ? 1 : 0
        const rightPinned = pins[right.id] === true ? 1 : 0
        if (leftPinned !== rightPinned) return rightPinned - leftPinned
        return (right.updatedAt || 0) - (left.updatedAt || 0)
      })
      const pinned = ordered.filter((session) => pins[session.id] === true)
      const rest = ordered.filter((session) => pins[session.id] !== true)
      const groups = []
      if (pinned.length > 0) {
        groups.push({ key: '__pinned__', kind: 'pinned', label: t('group.pinned'), depth: 0, sessions: pinned, ancestors: [], count: pinned.length })
      }
      const roots = buildCategoryTree(categories)
      const hasAssigned = (node) => rest.some((session) => assignments[session.id] === node.path) || node.children.some(hasAssigned)
      const addNode = (node, ancestors) => {
        const own = rest.filter((session) => assignments[session.id] === node.path)
        const children = node.children.filter(hasAssigned)
        if (own.length === 0 && children.length === 0) return 0
        const key = `cat:${node.path}`
        const group = { key, kind: 'category', label: node.name, path: node.path, depth: node.depth, sessions: own, ancestors, count: own.length }
        groups.push(group)
        let total = own.length
        for (const child of children) total += addNode(child, [...ancestors, key])
        group.count = total
        return total
      }
      for (const root of roots) addNode(root, [])
      const unfiled = rest.filter((session) => !categorySet.has(assignments[session.id]))
      if (unfiled.length > 0) {
        if (pinned.length === 0 && categories.length === 0) {
          groups.push({ key: '__flat__', kind: 'flat', label: '', depth: 0, sessions: unfiled, ancestors: [], count: unfiled.length })
        } else {
          groups.push({
            key: '__unfiled__', kind: 'unfiled',
            label: categories.length > 0 ? t('group.unfiled') : t('group.others'),
            depth: 0, sessions: unfiled, ancestors: [], count: unfiled.length,
          })
        }
      }
      return groups
    }

    function ConversationList({
      t, localeId, sessions, total, hasMore, listState, listError, query, onQueryChange,
      selectedId, threadLoading, onSelect, onRetry, onRefresh, searchInputRef,
      contentSearch, onRunContentSearch, onClearContentSearch, onCloseMobile, onOpenSettings,
      library, onClassify, onManageCategories,
    }) {
      const [collapsed, setCollapsed] = useState({})
      const libraryState = library || EMPTY_LIBRARY
      const toggleGroup = (key) => setCollapsed((current) => ({ ...current, [key]: !current[key] }))
      const normalizedQuery = query.trim()
      const activeSearch = contentSearch && contentSearch.query === normalizedQuery ? contentSearch : null
      const usingContentSearch = activeSearch !== null
      let titleFiltered = sessions
      if (normalizedQuery !== '') {
        const needle = normalizedQuery.toLocaleLowerCase()
        titleFiltered = sessions.filter((session) => String(session.title).toLocaleLowerCase().includes(needle))
      }
      const loadingList = listState === 'loading' || listState === 'idle'
      const countLabel = normalizedQuery === ''
        ? t('list.count', { n: total })
        : t('list.countFiltered', { matched: titleFiltered.length, total })

      let listBody
      if (usingContentSearch) {
        if (activeSearch.loading) {
          listBody = h('div', { className: 'dsv-list-state' }, h(Spinner, { size: 20 }), h('p', null, t('search.searching')))
        } else if (activeSearch.error) {
          listBody = h('div', { className: 'dsv-list-state' },
            h('div', { className: 'dsv-state-icon is-error' }, h(Icon, { name: 'alert', size: 20 })),
            h('p', { className: 'dsv-state-title' }, t('error.generic')),
            h('p', { className: 'dsv-state-text' }, errorText(activeSearch.error, t)),
            h('button', { type: 'button', className: 'dsv-btn is-small', onClick: onRunContentSearch }, h(Icon, { name: 'refresh', size: 14 }), h('span', null, t('action.retryContent'))))
        } else {
          const result = activeSearch.result
          listBody = h('div', { className: 'dsv-search-results' },
            h('div', { className: 'dsv-search-meta' },
              h('div', { className: 'dsv-search-meta-top' },
                h('span', { className: 'dsv-search-kicker' }, t('search.resultsTitle')),
                h('button', { type: 'button', className: 'dsv-link-btn', onClick: onClearContentSearch }, t('action.backToTitle'))),
              h('div', { className: 'dsv-search-meta-line' }, t('search.resultsMeta', { q: result.query, n: result.totalMatches, scanned: result.scanned, total: result.totalCandidates })),
              result.truncatedScan ? h('div', { className: 'dsv-inline-note is-soft' }, h(Icon, { name: 'info', size: 14 }), h('span', null, t('search.truncated', { scanned: result.scanned, total: result.totalCandidates }))) : null,
              result.failedCount > 0 ? h('div', { className: 'dsv-inline-note is-warn' }, h(Icon, { name: 'alert', size: 14 }), h('span', null, t('search.failed', { n: result.failedCount }))) : null),
            result.matches.length === 0
              ? h('div', { className: 'dsv-list-state' },
                h('div', { className: 'dsv-state-icon' }, h(Icon, { name: 'search', size: 21 })),
                h('p', { className: 'dsv-state-title' }, t('search.noHits', { q: result.query })))
              : h('div', { className: 'dsv-result-items' }, result.matches.map((match, index) => h('button', {
                key: `${match.conversationId}-${match.messageIndex}-${index}`, type: 'button',
                className: `dsv-result${match.conversationId === selectedId ? ' is-active' : ''}`,
                onClick: () => onSelect(match.conversationId, match.role === 'title' ? null : match.messageIndex),
              },
                h('div', { className: 'dsv-result-title' }, match.title || t('list.noTitle')),
                h('div', { className: 'dsv-result-snippet' }, match.snippet),
                h('div', { className: 'dsv-result-meta' },
                  h('span', { className: 'dsv-result-badge' }, match.role === 'title' ? t('search.titleHit') : t('search.messageHit', { n: match.messageIndex })),
                  h('span', null, match.role === 'title' ? '' : (match.role === 'user' ? t('role.you') : t('role.assistant'))),
                  h('span', null, formatRelative(match.updatedAt, localeId, t)))))))
        }
      } else if (loadingList && sessions.length === 0) {
        listBody = h('div', { className: 'dsv-list-skeleton' }, [0, 1, 2, 3, 4].map((item) => h('div', { key: item, className: 'dsv-skel-row' },
          h('div', { className: 'dsv-skel-line is-wide' }), h('div', { className: 'dsv-skel-line is-short' }))))
      } else if (listState === 'error' && sessions.length === 0) {
        listBody = h('div', { className: 'dsv-list-state' },
          h('div', { className: 'dsv-state-icon is-error' }, h(Icon, { name: 'alert', size: 20 })),
          h('p', { className: 'dsv-state-title' }, t('list.errorTitle')),
          h('p', { className: 'dsv-state-text' }, errorText(listError, t)),
          h('button', { type: 'button', className: 'dsv-btn is-small', onClick: onRetry }, h(Icon, { name: 'refresh', size: 14 }), h('span', null, t('action.retry'))))
      } else if (titleFiltered.length === 0) {
        listBody = h('div', { className: 'dsv-list-state' },
          h('div', { className: 'dsv-state-icon' }, h(Icon, { name: normalizedQuery === '' ? 'chat' : 'search', size: 21 })),
          h('p', { className: 'dsv-state-title' }, normalizedQuery === '' ? t('list.emptyTitle') : t('list.emptyFiltered', { q: normalizedQuery })),
          h('p', { className: 'dsv-state-text' }, normalizedQuery === '' ? t('list.emptyBody') : t('list.emptyFilteredHint')),
          normalizedQuery === '' ? h('button', { type: 'button', className: 'dsv-btn is-small', onClick: onRefresh }, h(Icon, { name: 'refresh', size: 14 }), h('span', null, t('action.refresh'))) : null)
      } else {
        const groups = buildConversationGroups(titleFiltered, libraryState, t)
        const row = (session) => {
          const active = session.id === selectedId
          const isPinned = libraryState.pins?.[session.id] === true
          const category = libraryState.assignments?.[session.id]
          const pinTitle = isPinned ? (session.upstreamPinned === true ? t('classify.pinnedBadgeUpstream') : t('classify.pinnedBadgeLocal')) : ''
          return h('div', { key: session.id, className: `dsv-conv-item${active ? ' is-active' : ''}` },
            h('button', {
              type: 'button', className: `dsv-conv${active ? ' is-active' : ''}`, title: formatFullTime(session.updatedAt, localeId),
              'aria-current': active ? 'true' : undefined, onClick: () => onSelect(session.id, null),
            },
              h('div', { className: 'dsv-conv-title' }, session.title || t('list.noTitle')),
              h('div', { className: 'dsv-conv-meta' },
                isPinned ? h('span', { className: 'dsv-conv-pin', title: pinTitle }, h(Icon, { name: 'pin', size: 11 }), h('span', null, session.upstreamPinned === true ? t('pin.tagUpstream') : t('pin.tagLocal'))) : null,
                h(Icon, { name: 'clock', size: 12 }),
                h('span', null, formatRelative(session.updatedAt, localeId, t)),
                category ? h('span', { className: 'dsv-conv-cat', title: t('classify.categoryLabel', { path: category }) }, category) : null,
                active && threadLoading ? h(Spinner, { size: 12 }) : null)),
            h('button', {
              type: 'button', className: 'dsv-conv-classify', title: t('action.classify'),
              'aria-label': `${t('action.classify')}: ${session.title || t('list.noTitle')}`,
              onClick: (event) => { event.stopPropagation(); onClassify(session) },
            }, h(Icon, { name: 'folder', size: 14 })))
        }
        const rendered = []
        for (const group of groups) {
          if (group.kind === 'flat') {
            for (const session of group.sessions) rendered.push(row(session))
            continue
          }
          if (group.ancestors.some((key) => collapsed[key] === true)) continue
          const isCollapsed = collapsed[group.key] === true
          rendered.push(h('div', { key: `group-${group.key}`, className: 'dsv-group' },
            h('button', {
              type: 'button', className: `dsv-group-head is-${group.kind}`, 'aria-expanded': isCollapsed ? 'false' : 'true',
              style: { paddingLeft: `${6 + (group.depth || 0) * 14}px` },
              title: isCollapsed ? t('group.expand') : t('group.collapse'), onClick: () => toggleGroup(group.key),
            },
              h(Icon, { name: group.kind === 'pinned' ? 'pin' : group.kind === 'category' ? 'folder' : 'chat', size: 13 }),
              h('span', { className: 'dsv-group-name' }, group.label),
              h('span', { className: 'dsv-group-count' }, group.count ?? group.sessions.length),
              h(Icon, { name: 'chevronDown', size: 12, className: isCollapsed ? 'dsv-rot-closed' : 'dsv-rot-open' })),
            isCollapsed ? null : group.sessions.map(row)))
        }
        listBody = h('div', { className: 'dsv-conv-list dsv-conv-groups', 'aria-label': t('list.title') },
          rendered,
          hasMore ? h('div', { className: 'dsv-list-footnote' }, h(Icon, { name: 'info', size: 13 }), h('span', null, t('list.moreHint', { n: total }))) : null)
      }

      return h('aside', { className: 'dsv-list', 'aria-label': t('list.title') },
        h('div', { className: 'dsv-list-head' },
          h('div', { className: 'dsv-list-titlebar' },
            h('h2', { className: 'dsv-list-title' }, t('list.title')),
            h('span', { className: 'dsv-list-count' }, loadingList && sessions.length === 0 ? t('common.loading') : countLabel),
            h('button', { type: 'button', className: 'dsv-icon-btn', onClick: onManageCategories, 'aria-label': t('action.manageCategories'), title: t('action.manageCategories') }, h(Icon, { name: 'folder', size: 15 })),
            h('button', { type: 'button', className: 'dsv-icon-btn dsv-mobile-only', onClick: onCloseMobile, 'aria-label': t('list.mobileClose'), title: t('list.mobileClose') }, h(Icon, { name: 'close', size: 16 }))),
          h('div', { className: 'dsv-searchbox' },
            h(Icon, { name: 'search', size: 15 }),
            h('input', {
              ref: searchInputRef, type: 'search', className: 'dsv-search-input', value: query,
              onChange: (event) => onQueryChange(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') { event.preventDefault(); if (normalizedQuery !== '') onRunContentSearch() }
                if (event.key === 'Escape' && query !== '') { event.preventDefault(); onQueryChange(''); if (activeSearch) onClearContentSearch() }
              },
              placeholder: t('search.placeholder'), 'aria-label': t('search.aria'), autoComplete: 'off', spellCheck: false,
            }),
            query !== '' ? h('button', { type: 'button', className: 'dsv-icon-btn dsv-search-clear', onClick: () => { onQueryChange(''); if (activeSearch) onClearContentSearch() }, 'aria-label': t('search.clear'), title: t('search.clear') }, h(Icon, { name: 'close', size: 13 })) : null),
          normalizedQuery !== '' && !usingContentSearch ? h('button', { type: 'button', className: 'dsv-content-search-btn', onClick: onRunContentSearch },
            h(Icon, { name: 'search', size: 14 }), h('span', null, t('search.contentButton', { q: normalizedQuery }))) : null,
          listState === 'error' && sessions.length > 0 ? h('div', { className: 'dsv-list-banner', role: 'status' },
            h(Icon, { name: 'alert', size: 14 }), h('span', null, errorText(listError, t)),
            h('button', { type: 'button', className: 'dsv-link-btn', onClick: onRetry }, t('action.retry'))) : null,
          listState === 'error' ? h('div', { className: 'dsv-list-banner-actions' },
            h('button', { type: 'button', className: 'dsv-link-btn', onClick: onRefresh }, t('action.refresh')),
            h('button', { type: 'button', className: 'dsv-link-btn', onClick: onOpenSettings }, t('action.connectNow'))) : null),
        h('div', { className: 'dsv-list-scroll' }, listBody))
    }

    function ExportMenu({ t, onExport, disabled = false }) {
      const [open, setOpen] = useState(false)
      const wrapRef = useRef(null)
      useEffect(() => {
        if (!open) return undefined
        const onDoc = (event) => { if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false) }
        const onKey = (event) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false) } }
        document.addEventListener('mousedown', onDoc)
        document.addEventListener('keydown', onKey)
        return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
      }, [open])
      const choose = (kind) => { setOpen(false); onExport(kind) }
      const item = (kind, icon, label, extraClass = '') => h('button', {
        key: kind, type: 'button', role: 'menuitem', className: `dsv-menu-item ${extraClass}`.trim(), disabled,
        onClick: () => choose(kind),
      }, h(Icon, { name: icon, size: 15 }), h('span', null, label))
      return h('div', { className: 'dsv-menu-wrap', ref: wrapRef },
        h('button', {
          type: 'button', className: 'dsv-btn is-ghost', 'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false',
          disabled, onClick: () => setOpen((value) => !value),
        }, h(Icon, { name: 'download', size: 15 }), h('span', null, t('action.export')), h(Icon, { name: 'chevronDown', size: 13, className: 'dsv-caret' })),
        open ? h('div', { className: 'dsv-menu', role: 'menu', 'aria-label': t('action.export') },
          item('md', 'download', t('action.exportCurrentMd')),
          item('json', 'book', t('action.exportCurrentJson')),
          h('div', { className: 'dsv-menu-sep', role: 'separator' }),
          item('all-md', 'download', t('action.exportAllMd')),
          item('all-json', 'book', t('action.exportAllJson'))) : null)
    }

    function ThinkingBlock({ t, text }) {
      const [open, setOpen] = useState(true)
      return h('div', { className: 'dsv-thinking' },
        h('button', {
          type: 'button', className: 'dsv-thinking-toggle', 'aria-expanded': open ? 'true' : 'false',
          onClick: () => setOpen((value) => !value),
        },
          h(Icon, { name: 'chevronDown', size: 13, className: open ? 'dsv-rot-open' : 'dsv-rot-closed' }),
          h(Icon, { name: 'spark', size: 14 }),
          h('span', null, t('reader.thinking')),
          h('span', { className: 'dsv-thinking-count' }, t('reader.thinkingChars', { n: text.length }))),
        open ? h('div', { className: 'dsv-thinking-body' }, h(Markdown, { text })) : null)
    }

    function MessageItem({ t, localeId, message, index, showThinking, highlighted, onCopyMessage }) {
      const isUser = message.role === 'user'
      return h('article', {
        className: `dsv-msg ${isUser ? 'is-user' : 'is-assistant'}${highlighted ? ' is-focus' : ''}`,
        'data-message-index': index, id: `dsv-msg-${index}`, 'aria-label': `${isUser ? t('role.you') : t('role.assistant')} · ${index}`,
      },
        h('div', { className: 'dsv-msg-head' },
          h('span', { className: `dsv-msg-avatar${isUser ? ' is-user' : ''}` }, h(Icon, { name: isUser ? 'chat' : 'spark', size: 14 })),
          h('span', { className: 'dsv-msg-role' }, isUser ? t('role.you') : t('role.assistant')),
          message.createdAt ? h('span', { className: 'dsv-msg-time', title: t('reader.localTime') }, formatFullTime(message.createdAt, localeId)) : null,
          message.incomplete ? h('span', { className: 'dsv-pill is-warn' }, t('reader.incomplete')) : null,
          h('span', { className: 'dsv-msg-spacer' }),
          h('button', {
            type: 'button', className: 'dsv-icon-btn dsv-msg-copy', title: t('action.copyMessage'),
            'aria-label': t('action.copyMessage'), onClick: () => onCopyMessage(message),
          }, h(Icon, { name: 'copy', size: 14 }))),
        showThinking && message.thinking ? h(ThinkingBlock, { t, text: message.thinking }) : null,
        h('div', { className: 'dsv-msg-body' },
          message.text
            ? h(Markdown, { text: message.text })
            : h('p', { className: 'dsv-msg-empty' }, t('reader.emptyMessage'))))
    }

    function Reader({
      t, localeId, thread, selectedSession, showThinking, onToggleThinking, briefOpen, onToggleBrief,
      focusMessageIndex, focusNonce, onCopyAll, onCopyMessage, onExport, onRetry, onOpenSettings,
      onOpenMobileList, onRefresh, exporting, onClassify,
    }) {
      const scrollRef = useRef(null)
      const conversation = thread.conversation ?? selectedSession ?? null
      const title = conversation?.title ?? t('app.title')
      const loaded = !thread.loading && !thread.error && thread.id !== null

      useEffect(() => {
        const node = scrollRef.current
        if (!node || thread.loading) return
        if (focusMessageIndex !== null && focusMessageIndex !== undefined) {
          const target = node.querySelector(`[data-message-index="${focusMessageIndex}"]`)
          if (target && typeof target.scrollIntoView === 'function') {
            target.scrollIntoView({ block: 'center', behavior: 'smooth' })
            return
          }
        }
        node.scrollTop = 0
      }, [thread.loading, thread.id, focusMessageIndex, focusNonce])

      if (thread.id === null && !thread.loading) {
        return h('section', { className: 'dsv-reader' },
          h('div', { className: 'dsv-reader-empty' },
            h('button', { type: 'button', className: 'dsv-icon-btn dsv-mobile-only dsv-empty-mobile-list', onClick: onOpenMobileList, 'aria-label': t('action.backToList') }, h(Icon, { name: 'list', size: 18 })),
            h('div', { className: 'dsv-empty-art' }, h(Icon, { name: 'book', size: 36 })),
            h('h2', null, t('reader.noSelectionTitle')),
            h('p', null, t('reader.noSelectionHint'))))
      }

      const authError = thread.error && (thread.error.code === 'TOKEN_INVALID' || thread.error.code === 'NOT_CONFIGURED')
      return h('section', { className: 'dsv-reader' },
        h('header', { className: 'dsv-reader-head' },
          h('div', { className: 'dsv-reader-titlerow' },
            h('button', { type: 'button', className: 'dsv-icon-btn dsv-mobile-only', onClick: onOpenMobileList, 'aria-label': t('action.backToList') }, h(Icon, { name: 'list', size: 18 })),
            h('div', { className: 'dsv-reader-titles' },
              h('h1', { className: 'dsv-reader-title', title }, title),
              h('div', { className: 'dsv-reader-meta' },
                conversation?.updatedAt ? h('span', null, h(Icon, { name: 'clock', size: 13 }), h('span', null, t('reader.meta', { time: formatRelative(conversation.updatedAt, localeId, t), n: thread.totalMessages || thread.messages.length }))) : null,
                conversation?.url ? h('a', { className: 'dsv-inline-link', href: conversation.url, target: '_blank', rel: 'noopener noreferrer' }, h(Icon, { name: 'external', size: 13 }), h('span', null, t('action.openOriginal'))) : null)),
            null),
          loaded ? h('div', { className: 'dsv-reader-toolbar' },
            h('div', { className: 'dsv-reader-actions' },
              h('button', { type: 'button', className: 'dsv-btn is-ghost', onClick: onCopyAll, title: t('reader.copyAllHint') }, h(Icon, { name: 'copy', size: 15 }), h('span', null, t('action.copyAll'))),
              h('button', { type: 'button', className: 'dsv-btn is-ghost', onClick: () => onClassify(thread.conversation ?? selectedSession), title: t('action.classify') }, h(Icon, { name: 'folder', size: 15 }), h('span', null, t('action.classifyShort'))),
              h(ExportMenu, { t, onExport, disabled: exporting }),
              h('button', {
                type: 'button', className: `dsv-btn is-ghost${briefOpen ? ' is-active' : ''}`, 'aria-pressed': briefOpen ? 'true' : 'false',
                onClick: onToggleBrief, title: t('action.toggleBrief'),
              }, h(Icon, { name: 'spark', size: 15 }), h('span', null, t('action.toggleBrief'))),
              h('button', {
                type: 'button', className: `dsv-btn is-ghost${showThinking ? ' is-active' : ''}`, 'aria-pressed': showThinking ? 'true' : 'false',
                onClick: onToggleThinking, title: showThinking ? t('action.hideThinking') : t('action.showThinking'),
              }, h(Icon, { name: showThinking ? 'eyeOff' : 'eye', size: 15 }), h('span', null, showThinking ? t('action.hideThinking') : t('action.showThinking'))))) : null),
        h('div', { className: 'dsv-reader-scroll', ref: scrollRef },
          thread.loading ? h('div', { className: 'dsv-reader-loading', role: 'status', 'aria-live': 'polite' },
            h('div', { className: 'dsv-loading-label' }, h(Spinner, { size: 18 }), h('span', null, t('reader.loading'))),
            [0, 1, 2].map((group) => h('div', { key: group, className: 'dsv-msg-skeleton' },
              h('div', { className: 'dsv-skel-line is-avatar' }), h('div', { className: 'dsv-skel-line is-wide' }), h('div', { className: 'dsv-skel-line is-mid' }), h('div', { className: 'dsv-skel-line is-short' })))) : null,
          thread.error ? h('div', { className: 'dsv-reader-state', role: 'alert' },
            h('div', { className: 'dsv-state-icon is-error' }, h(Icon, { name: authError ? 'key' : 'alert', size: 24 })),
            h('h2', null, authError ? t('reader.authTitle') : t('reader.errorTitle')),
            h('p', null, authError ? t('reader.authBody') : errorText(thread.error, t)),
            h('div', { className: 'dsv-state-actions' },
              authError ? h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: onOpenSettings }, h(Icon, { name: 'key', size: 15 }), h('span', null, t('action.connectNow'))) : null,
              h('button', { type: 'button', className: 'dsv-btn', onClick: onRetry }, h(Icon, { name: 'refresh', size: 15 }), h('span', null, t('action.retry'))),
              h('button', { type: 'button', className: 'dsv-btn is-ghost', onClick: onRefresh }, h(Icon, { name: 'refresh', size: 15 }), h('span', null, t('action.refresh'))))) : null,
          loaded ? (thread.messages.length === 0
            ? h('div', { className: 'dsv-reader-state' },
              h('div', { className: 'dsv-state-icon' }, h(Icon, { name: 'chat', size: 24 })),
              h('h2', null, t('reader.emptyConversation')))
            : h('div', { className: 'dsv-messages' },
              thread.messages.map((message, index) => h(MessageItem, {
                key: `${message.id ?? 'm'}-${index}`, t, localeId, message, index: index + 1,
                showThinking, highlighted: focusMessageIndex === index + 1,
                onCopyMessage,
              })),
              h('div', { className: 'dsv-endnote' }, h('span', { className: 'dsv-endnote-line' }), h('span', null, t('reader.endNote', { n: thread.messages.length })), h('span', { className: 'dsv-endnote-line' })))) : null))
    }

    function BriefPanel({
      t, localeId, thread, briefOpen, onClose, onJumpToMessage, onCopyBrief, onExportBrief,
      onExtractBrief, onRetryBrief, autoBrief, exporting, onOpenSettings,
    }) {
      const brief = thread.brief
      const scrollRef = useRef(null)
      useEffect(() => { if (brief && scrollRef.current) scrollRef.current.scrollTop = 0 }, [brief?.generatedAt])
      const loading = thread.briefLoading || thread.loading
      const showDisabled = autoBrief === false && !loading && !thread.briefError && !brief && !thread.loading && !thread.error
      let content
      if (loading) {
        content = h('div', { className: 'dsv-brief-loading', role: 'status', 'aria-live': 'polite' },
          h('div', { className: 'dsv-loading-label' }, h(Spinner, { size: 16 }), h('span', null, t('brief.loading'))),
          h('div', { className: 'dsv-brief-skel is-card' }),
          h('div', { className: 'dsv-skel-line is-wide' }), h('div', { className: 'dsv-skel-line is-mid' }),
          h('div', { className: 'dsv-skel-line is-wide' }), h('div', { className: 'dsv-skel-line is-short' }))
      } else if (thread.briefError) {
        content = h('div', { className: 'dsv-brief-state', role: 'alert' },
          h('div', { className: 'dsv-state-icon is-error' }, h(Icon, { name: 'alert', size: 22 })),
          h('h3', null, t('brief.errorTitle')),
          h('p', null, errorText(thread.briefError, t)),
          (thread.briefError.code === 'TOKEN_INVALID' || thread.briefError.code === 'NOT_CONFIGURED')
            ? h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: onOpenSettings }, h(Icon, { name: 'key', size: 14 }), h('span', null, t('action.connectNow')))
            : h('button', { type: 'button', className: 'dsv-btn', onClick: onRetryBrief }, h(Icon, { name: 'refresh', size: 14 }), h('span', null, t('brief.retry'))))
      } else if (showDisabled) {
        content = h('div', { className: 'dsv-brief-state' },
          h('div', { className: 'dsv-state-icon is-accent' }, h(Icon, { name: 'spark', size: 23 })),
          h('h3', null, t('brief.disabledTitle')),
          h('p', null, t('brief.disabledBody')),
          h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: onExtractBrief }, h(Icon, { name: 'spark', size: 14 }), h('span', null, t('action.extract'))))
      } else if (brief) {
        const stats = brief.stats
        content = h('div', { className: 'dsv-brief-body' },
          h('div', { className: 'dsv-brief-stats' }, t('brief.stats', { turns: stats.userTurns, answers: stats.assistantMessages })),
          h('div', { className: 'dsv-conclusion-card' },
            h('div', { className: 'dsv-conclusion-label' }, h(Icon, { name: 'spark', size: 14 }), h('span', null, t('brief.oneLine'))),
            brief.conclusion.text
              ? h('p', { className: 'dsv-conclusion-text' }, brief.conclusion.text)
              : h('p', { className: 'dsv-conclusion-text is-muted' }, stats.answeredTurns === 0 ? t('brief.noAnswer') : t('brief.noConclusion')),
            brief.conclusion.messageIndex !== null
              ? h('button', { type: 'button', className: 'dsv-basis-btn', onClick: () => onJumpToMessage(brief.conclusion.messageIndex), title: t('brief.basisJump') },
                h(Icon, { name: 'chevronRight', size: 12 }), h('span', null, t('brief.basis', { n: brief.conclusion.messageIndex }))) : null),
          brief.keyPoints.length > 0 || brief.actionItems.length === 0 ? h('section', { className: 'dsv-brief-section' },
            h('h3', { className: 'dsv-brief-h3' }, t('brief.keyPoints')),
            brief.keyPoints.length > 0
              ? h('ol', { className: 'dsv-points' }, brief.keyPoints.map((point, index) => h('li', { key: index }, h('span', { className: 'dsv-point-num' }, String(index + 1).padStart(2, '0')), h('span', { className: 'dsv-point-text' }, point))))
              : h('p', { className: 'dsv-brief-muted' }, stats.answeredTurns === 0 ? t('brief.noAnswer') : t('brief.noPoints'))) : null,
          brief.actionItems.length > 0 ? h('section', { className: 'dsv-brief-section' },
            h('h3', { className: 'dsv-brief-h3' }, t('brief.actions')),
            h('ul', { className: 'dsv-actions-list' }, brief.actionItems.map((item, index) => h('li', { key: index }, h('span', { className: 'dsv-action-box', 'aria-hidden': true }, h(Icon, { name: 'check', size: 11 })), h('span', null, item))))) : null,
          brief.turns.length > 0 && stats.userTurns > 1 ? h('section', { className: 'dsv-brief-section' },
            h('h3', { className: 'dsv-brief-h3' }, t('brief.qa')),
            h('div', { className: 'dsv-qa-list' }, brief.turns.map((turn) => h('div', { key: turn.index, className: 'dsv-qa' },
              h('button', {
                type: 'button', className: 'dsv-qa-question', onClick: () => onJumpToMessage(turn.questionMessageIndex ?? turn.answerMessageIndex),
                title: t('brief.locate'), disabled: turn.questionMessageIndex === null && turn.answerMessageIndex === null,
              },
                h('span', { className: 'dsv-qa-index' }, String(turn.index)),
                h('span', { className: 'dsv-qa-qtext' }, turn.question),
                h(Icon, { name: 'chevronRight', size: 13, className: 'dsv-qa-arrow' })),
              h('div', { className: 'dsv-qa-answer' },
                turn.hasAnswer
                  ? (turn.conclusion !== '' && turn.conclusion !== brief.conclusion.text
                    ? h('p', { className: 'dsv-qa-conclusion' }, turn.conclusion)
                    : (turn.conclusion === '' ? h('p', { className: 'dsv-qa-conclusion is-muted' }, t('brief.noConclusion')) : null))
                  : h('p', { className: 'dsv-qa-conclusion is-muted' }, t('brief.answerMissing'))))))) : null,
          brief.stats.omittedTurns > 0 ? h('p', { className: 'dsv-brief-muted' }, t('brief.omitted', { n: brief.stats.omittedTurns })) : null,
          h('p', { className: 'dsv-brief-footnote' }, t('brief.footnote')),
          h('div', { className: 'dsv-brief-actions' },
            h('button', { type: 'button', className: 'dsv-btn is-small', onClick: onCopyBrief }, h(Icon, { name: 'copy', size: 14 }), h('span', null, t('action.copyBrief'))),
            h('button', { type: 'button', className: 'dsv-btn is-small', onClick: onExportBrief, disabled: exporting }, h(Icon, { name: 'download', size: 14 }), h('span', null, t('action.exportBrief')))))
      } else {
        content = h('div', { className: 'dsv-brief-state' },
          h('div', { className: 'dsv-state-icon is-accent' }, h(Icon, { name: 'spark', size: 23 })),
          h('h3', null, t('brief.disabledTitle')),
          h('p', null, t('brief.disabledBody')),
          thread.error ? null : h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: onExtractBrief }, h(Icon, { name: 'spark', size: 14 }), h('span', null, t('action.extract'))))
      }
      return h('aside', { className: `dsv-brief${briefOpen ? '' : ' is-collapsed'}`, 'aria-label': t('brief.title') },
        h('div', { className: 'dsv-brief-head' },
          h('div', { className: 'dsv-brief-heading' },
            h('span', { className: 'dsv-brief-title' }, t('brief.title')),
            h('span', { className: 'dsv-pill is-accent' }, t('brief.badge'))),
          h('div', { className: 'dsv-brief-head-actions' },
            brief ? h('button', { type: 'button', className: 'dsv-icon-btn', onClick: onRetryBrief, disabled: thread.briefLoading || exporting, title: t('brief.retry'), 'aria-label': t('brief.retry') }, h(Icon, { name: 'refresh', size: 15 })) : null,
            h('button', { type: 'button', className: 'dsv-icon-btn', onClick: onClose, title: t('action.close'), 'aria-label': t('action.close') }, h(Icon, { name: 'close', size: 16 })))),
        h('div', { className: 'dsv-brief-scroll', ref: scrollRef }, content))
    }

    function DialogFrame({ t, title, subtitle, icon = 'folder', width = 560, onClose, children, footer }) {
      const panelRef = useRef(null)
      const closeRef = useRef(null)
      const previousRef = useRef(null)
      useEffect(() => {
        previousRef.current = document.activeElement
        const timer = setTimeout(() => { closeRef.current?.focus() }, 30)
        const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); onClose() } }
        document.addEventListener('keydown', onKey)
        return () => {
          clearTimeout(timer)
          document.removeEventListener('keydown', onKey)
          try { previousRef.current?.focus?.() } catch { /* opener may be gone */ }
        }
      }, [onClose])
      const trapFocus = (event) => {
        if (event.key !== 'Tab') return
        const root = panelRef.current
        if (!root) return
        const nodes = [...root.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')]
          .filter((node) => node.offsetParent !== null || node === document.activeElement)
        if (nodes.length === 0) return
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
      return h('div', { className: 'dsv-dialog-layer', onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() } },
        h('div', { className: 'dsv-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, ref: panelRef, onKeyDown: trapFocus, style: { maxWidth: `${width}px` } },
          h('div', { className: 'dsv-dialog-head' },
            h('div', { className: 'dsv-dialog-heading' },
              h('span', { className: 'dsv-dialog-icon' }, h(Icon, { name: icon, size: 18 })),
              h('div', { className: 'dsv-dialog-heading-copy' }, h('h2', null, title), subtitle ? h('p', null, subtitle) : null)),
            h('button', { ref: closeRef, type: 'button', className: 'dsv-icon-btn', onClick: onClose, 'aria-label': t('action.close'), title: t('action.close') }, h(Icon, { name: 'close', size: 18 }))),
          h('div', { className: 'dsv-dialog-body' }, children),
          footer ? h('div', { className: 'dsv-dialog-foot' }, footer) : null))
    }

    function ClassifyDialog({ t, localeId, target, library, onClose, onSaved, onToast, onManage }) {
      const state = library || EMPTY_LIBRARY
      const initialPath = state.assignments?.[target.id] ?? ''
      const initialPinned = state.pins?.[target.id] === true
      const [selected, setSelected] = useState(initialPath)
      const [pinned, setPinned] = useState(initialPinned)
      const [newCategory, setNewCategory] = useState('')
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState(null)
      const options = flattenCategories(state.categories || [])
      const typingNew = newCategory.trim() !== ''
      const save = async () => {
        if (saving) return
        const newPath = newCategory.trim()
        if (!newPath && selected === initialPath && pinned === initialPinned) { onClose(); return }
        setSaving(true)
        setError(null)
        let latest = library
        try {
          if (newPath !== '') {
            const result = await api('/library', { action: 'assign', conversationId: target.id, categoryPath: newPath, createCategory: true })
            latest = result.library
          } else if (selected !== initialPath) {
            const result = await api('/library', { action: 'assign', conversationId: target.id, categoryPath: selected === '' ? null : selected, createCategory: false })
            latest = result.library
          }
          if (pinned !== initialPinned) {
            const result = await api('/library', {
              action: 'pin', conversationId: target.id, pinned,
              session: { id: target.id, title: target.title, updatedAt: target.updatedAt, upstreamPinned: target.upstreamPinned === true },
            })
            latest = result.library
          }
          onSaved(latest)
          onToast(t('classify.saved'))
          onClose()
        } catch (failure) {
          if (latest !== library) onSaved(latest)
          setError(errorText(failure, t))
        } finally { setSaving(false) }
      }
      return h(DialogFrame, {
        t, title: t('classify.title'), subtitle: t('classify.subtitle', { title: target.title || t('list.noTitle') }), icon: 'folder', width: 560, onClose,
        footer: [
          h('button', { key: 'manage', type: 'button', className: 'dsv-btn is-ghost', onClick: onManage, disabled: saving }, h(Icon, { name: 'settings', size: 14 }), h('span', null, t('classify.manage'))),
          h('span', { key: 'spacer', className: 'dsv-dialog-foot-spacer' }),
          h('button', { key: 'cancel', type: 'button', className: 'dsv-btn is-ghost', onClick: onClose, disabled: saving }, t('action.cancel')),
          h('button', { key: 'save', type: 'button', className: 'dsv-btn is-primary', onClick: save, disabled: saving }, saving ? h(Spinner, { size: 14 }) : h(Icon, { name: 'folder', size: 14 }), h('span', null, saving ? t('classify.saving') : t('classify.save'))),
        ],
      },
        h('div', { className: 'dsv-classify-target' },
          h('div', { className: 'dsv-classify-target-title' }, target.title || t('list.noTitle')),
          h('div', { className: 'dsv-classify-target-meta' },
            target.upstreamPinned === true ? h('span', { className: 'dsv-pill is-accent' }, h(Icon, { name: 'pin', size: 11 }), t('classify.upstreamPin')) : null,
            target.updatedAt ? h('span', { className: 'dsv-classify-target-time' }, formatRelative(target.updatedAt, localeId, t)) : null)),
        h('div', { className: 'dsv-classify-pin' },
          h(Switch, { checked: pinned, onChange: setPinned, label: t('classify.pin'), hint: t('classify.pinHint') })),
        h('div', { className: 'dsv-field-label' }, t('classify.currentCategory')),
        h('div', { className: 'dsv-radio-list', role: 'radiogroup', 'aria-label': t('classify.currentCategory') },
          h('label', { className: `dsv-radio-row${!typingNew && selected === '' ? ' is-selected' : ''}` },
            h('input', { type: 'radio', name: 'dsv-classify-path', checked: !typingNew && selected === '', onChange: () => { setSelected(''); setNewCategory('') } }),
            h('span', { className: 'dsv-radio-text' }, t('classify.unclassified'))),
          options.map((node) => h('label', {
            key: node.path, className: `dsv-radio-row${!typingNew && selected === node.path ? ' is-selected' : ''}`,
            style: { paddingLeft: `${10 + node.depth * 18}px` },
          },
            h('input', { type: 'radio', name: 'dsv-classify-path', checked: !typingNew && selected === node.path, onChange: () => { setSelected(node.path); setNewCategory('') } }),
            h(Icon, { name: 'folder', size: 14 }),
            h('span', { className: 'dsv-radio-text' }, node.label)))),
        h('div', { className: 'dsv-classify-new' },
          h('label', { className: 'dsv-field-label', htmlFor: 'dsv-classify-new-input' }, t('classify.newCategory')),
          h('input', {
            id: 'dsv-classify-new-input', className: 'dsv-input', value: newCategory,
            onChange: (event) => { setNewCategory(event.target.value); if (error) setError(null); if (event.target.value.trim() !== '') setSelected('') },
            placeholder: t('classify.newCategoryPlaceholder'), autoComplete: 'off', spellCheck: false,
          }),
          h('div', { className: 'dsv-setting-hint' }, t('classify.newCategoryHint'))),
        error ? h('div', { className: 'dsv-form-error dsv-dialog-error', role: 'alert' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, error)) : null)
    }

    function CategoryRow({ t, node, count, busy, editing, editValue, confirmDelete, onEditStart, onEditChange, onEditCancel, onRename, onDelete, onAddChild }) {
      return h('div', { className: 'dsv-cat-row', style: { paddingLeft: `${node.depth * 18}px` } },
        editing ? h('div', { className: 'dsv-cat-editing' },
          h('input', {
            className: 'dsv-input dsv-cat-edit-input', value: editValue, autoFocus: true,
            onChange: (event) => onEditChange(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') { event.preventDefault(); onRename() }
              if (event.key === 'Escape') { event.stopPropagation(); onEditCancel() }
            },
            placeholder: t('categories.renamePlaceholder'), 'aria-label': t('categories.renamePlaceholder'),
          }),
          h('button', { type: 'button', className: 'dsv-btn is-small is-primary', onClick: onRename, disabled: busy }, t('categories.renameSave')),
          h('button', { type: 'button', className: 'dsv-btn is-small is-ghost', onClick: onEditCancel, disabled: busy }, t('action.cancel')))
        : h('div', { className: 'dsv-cat-main' },
          h(Icon, { name: 'folder', size: 15 }),
          h('span', { className: 'dsv-cat-name' }, node.label),
          h('span', { className: 'dsv-cat-count' }, count),
          h('div', { className: 'dsv-cat-actions' },
            node.depth < 3 ? h('button', { type: 'button', className: 'dsv-icon-btn', title: t('categories.addChild'), 'aria-label': `${t('categories.addChild')}: ${node.label}`, onClick: onAddChild }, h(Icon, { name: 'plus', size: 14 })) : null,
            h('button', { type: 'button', className: 'dsv-icon-btn', title: t('categories.rename'), 'aria-label': `${t('categories.rename')}: ${node.label}`, onClick: onEditStart }, h(Icon, { name: 'pencil', size: 14 })),
            h('button', {
              type: 'button', className: `dsv-btn is-small ${confirmDelete ? 'is-danger is-confirming' : 'is-danger'}`, disabled: busy,
              title: confirmDelete ? t('categories.deleteHint') : t('categories.delete'),
              onClick: onDelete,
            }, h(Icon, { name: 'trash', size: 13 }), h('span', null, confirmDelete ? t('categories.confirmDelete') : t('categories.delete'))))))
    }

    function CategoryManagerDialog({ t, library, onClose, onSaved, onToast }) {
      const state = library || EMPTY_LIBRARY
      const [newPath, setNewPath] = useState('')
      const [editingPath, setEditingPath] = useState(null)
      const [editValue, setEditValue] = useState('')
      const [confirmDelete, setConfirmDelete] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const inputRef = useRef(null)
      const options = flattenCategories(state.categories || [])
      const assignments = state.assignments || {}
      const countFor = (path) => Object.values(assignments).filter((assigned) => assigned === path || assigned.startsWith(`${path}/`)).length
      const call = async (action, payload, successKey) => {
        if (busy) return false
        setBusy(true)
        setError(null)
        try {
          const result = await api('/library', { action, ...payload })
          onSaved(result.library)
          if (successKey) onToast(t(successKey))
          return true
        } catch (failure) {
          setError(errorText(failure, t))
          return false
        } finally { setBusy(false) }
      }
      const create = async () => {
        const path = newPath.trim()
        if (path === '') { setError(t('categories.newPlaceholder')); return }
        if (await call('createCategory', { path }, 'categories.created')) { setNewPath(''); setEditingPath(null) }
      }
      const saveRename = async () => {
        if (editingPath === null) return
        if (editValue.trim() === editingPath) { setEditingPath(null); return }
        if (await call('renameCategory', { path: editingPath, newPath: editValue.trim() }, 'categories.renamed')) { setEditingPath(null); setEditValue('') }
      }
      const remove = async (path) => {
        if (confirmDelete !== path) { setConfirmDelete(path); return }
        if (await call('deleteCategory', { path }, 'categories.deleted')) { setConfirmDelete(null); setEditingPath(null) }
      }
      return h(DialogFrame, {
        t, title: t('categories.title'), subtitle: t('categories.subtitle'), icon: 'folder', width: 610, onClose,
        footer: [
          h('span', { key: 'hint', className: 'dsv-dialog-foot-hint' }, t('categories.closedHint')),
          h('button', { key: 'done', type: 'button', className: 'dsv-btn is-primary', onClick: onClose, disabled: busy }, t('action.close')),
        ],
      },
        h('div', { className: 'dsv-cat-create' },
          h('input', {
            ref: inputRef, className: 'dsv-input', value: newPath, placeholder: t('categories.newPlaceholder'),
            onChange: (event) => { setNewPath(event.target.value); if (error) setError(null) },
            onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); create() } },
            autoComplete: 'off', spellCheck: false, 'aria-label': t('categories.newPlaceholder'),
          }),
          h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: create, disabled: busy || newPath.trim() === '' }, h(Icon, { name: 'plus', size: 14 }), h('span', null, t('categories.create')))),
        options.length === 0
          ? h('div', { className: 'dsv-cat-empty' }, h(Icon, { name: 'folder', size: 24 }), h('p', null, t('categories.empty')))
          : h('div', { className: 'dsv-cat-list' }, options.map((node) => h(CategoryRow, {
            key: node.path, t, node, count: countFor(node.path), busy,
            editing: editingPath === node.path, editValue,
            confirmDelete: confirmDelete === node.path,
            onEditStart: () => { setEditingPath(node.path); setEditValue(node.path); setConfirmDelete(null) },
            onEditChange: setEditValue,
            onEditCancel: () => setEditingPath(null),
            onRename: saveRename,
            onDelete: () => remove(node.path),
            onAddChild: () => { setNewPath(`${node.path}/`); setEditingPath(null); setConfirmDelete(null); inputRef.current?.focus() },
          }))),
        error ? h('div', { className: 'dsv-form-error dsv-dialog-error', role: 'alert' }, h(Icon, { name: 'alert', size: 15 }), h('span', null, error)) : null)
    }

    function SettingsPanel({
      t, status, prefs, onClose, onSaved, onTokenUpdated, onTokenCleared, onClearCache, onToast,
    }) {
      const [draft, setDraft] = useState({ ...DEFAULT_PREFS, ...prefs })
      const [saving, setSaving] = useState(false)
      const [saveError, setSaveError] = useState(null)
      const [clearing, setClearing] = useState(false)
      const [confirmClear, setConfirmClear] = useState(false)
      const [cacheBusy, setCacheBusy] = useState(false)
      const panelRef = useRef(null)
      const closeRef = useRef(null)
      const previousFocusRef = useRef(null)
      const dirty = JSON.stringify(draft) !== JSON.stringify({ ...DEFAULT_PREFS, ...prefs })
      const set = (key, value) => { setDraft((current) => ({ ...current, [key]: value })); if (saveError) setSaveError(null) }

      useEffect(() => {
        previousFocusRef.current = document.activeElement
        const timer = setTimeout(() => { closeRef.current?.focus() }, 30)
        const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); onClose() } }
        document.addEventListener('keydown', onKey)
        return () => {
          clearTimeout(timer)
          document.removeEventListener('keydown', onKey)
          try { previousFocusRef.current?.focus?.() } catch { /* previous control may be gone */ }
        }
      }, [onClose])

      const trapFocus = (event) => {
        if (event.key !== 'Tab') return
        const root = panelRef.current
        if (!root) return
        const nodes = [...root.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')]
          .filter((node) => node.offsetParent !== null || node === document.activeElement)
        if (nodes.length === 0) return
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }

      const save = async () => {
        if (saving) return
        setSaving(true)
        setSaveError(null)
        try {
          const json = await api('/preferences', { preferences: draft })
          onSaved(json.preferences)
        } catch (failure) {
          setSaveError(errorText(failure, t))
        } finally { setSaving(false) }
      }

      const clearToken = async () => {
        if (clearing) return
        if (!confirmClear) { setConfirmClear(true); return }
        setClearing(true)
        try {
          const json = await api('/token/clear', {})
          setConfirmClear(false)
          onTokenCleared(json.status)
        } catch (failure) {
          onToast(errorText(failure, t), 'warn')
        } finally { setClearing(false) }
      }

      const clearCache = async () => {
        if (cacheBusy) return
        setCacheBusy(true)
        try { await onClearCache() } finally { setCacheBusy(false) }
      }

      const tokenStatus = status?.token ?? { configured: false, available: true, writable: true }
      const tokenSource = status?.token?.source
      const sourceText = tokenSource === 'environment' || tokenSource === 'env'
        ? t('settings.tokenSourceEnv')
        : tokenSource
          ? t('settings.tokenSourceStored', { ref: status?.credentialRef ?? 'DEEPSEEK_WEB_TOKEN' })
          : t('settings.tokenSourceUnknown', { ref: status?.credentialRef ?? 'DEEPSEEK_WEB_TOKEN' })
      const ttl = Math.round((status?.config?.cacheTtlMs ?? 0) / 1000)
      return h('div', { className: 'dsv-settings-layer', onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() } },
        h('div', { className: 'dsv-settings-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dsv-settings-title', ref: panelRef, onKeyDown: trapFocus },
          h('div', { className: 'dsv-settings-head' },
            h('div', { className: 'dsv-settings-head-copy' },
              h('div', { className: 'dsv-settings-eyebrow' }, h(Icon, { name: 'settings', size: 14 }), h('span', null, 'DeepSeek Viewer')),
              h('h2', { id: 'dsv-settings-title' }, t('settings.title')),
              h('p', null, t('settings.subtitle'))),
            h('button', { ref: closeRef, type: 'button', className: 'dsv-icon-btn', onClick: onClose, 'aria-label': t('settings.close'), title: t('settings.close') }, h(Icon, { name: 'close', size: 18 }))),
          h('div', { className: 'dsv-settings-scroll' },
            h('section', { className: 'dsv-settings-section' },
              h('h3', { className: 'dsv-settings-h3' }, h(Icon, { name: 'key', size: 15 }), h('span', null, t('settings.connection'))),
              h('div', { className: 'dsv-token-status' },
                h('span', { className: `dsv-status-dot${tokenStatus.configured ? ' is-on' : ''}` }),
                h('div', { className: 'dsv-token-status-copy' },
                  h('strong', null, tokenStatus.configured ? t('settings.tokenConnected') : (status?.anonymous ? t('settings.anonymousMode') : t('settings.tokenDisconnected'))),
                  h('span', null, sourceText))),
              tokenStatus.configured ? h('div', { className: 'dsv-settings-hint' }, t('settings.clearTokenHint')) : null,
              h('div', { className: 'dsv-settings-subhead' }, t('settings.updateTokenHint')),
              h(TokenForm, { t, compact: true, onSuccess: onTokenUpdated }),
              tokenStatus.configured ? h('div', { className: 'dsv-token-clear-row' },
                h('button', {
                  type: 'button', className: `dsv-btn is-danger${confirmClear ? ' is-confirming' : ''}`, disabled: clearing,
                  onClick: clearToken, onBlur: () => { if (!clearing) setConfirmClear(false) },
                }, h(Icon, { name: 'trash', size: 14 }), h('span', null, confirmClear ? t('action.confirmClear') : t('action.clearToken')))) : null,
              !tokenStatus.writable && tokenStatus.configured ? h('div', { className: 'dsv-inline-note is-warn' }, h(Icon, { name: 'alert', size: 14 }), h('span', null, t('settings.tokenReadonly'))) : null),
            h('section', { className: 'dsv-settings-section' },
              h('h3', { className: 'dsv-settings-h3' }, h(Icon, { name: 'book', size: 15 }), h('span', null, t('settings.reading'))),
              h(Switch, { checked: draft.showThinking, onChange: (value) => set('showThinking', value), label: t('settings.showThinking'), hint: t('settings.showThinkingHint') }),
              h('div', { className: 'dsv-setting-row is-column' },
                h('div', { className: 'dsv-setting-copy' },
                  h('label', { className: 'dsv-setting-label', htmlFor: 'dsv-density' }, t('settings.density')),
                  h('div', { className: 'dsv-setting-hint' }, t('settings.densityCompact'))),
                h('select', { id: 'dsv-density', className: 'dsv-select', value: draft.density, onChange: (event) => set('density', event.target.value) },
                  h('option', { value: 'comfortable' }, t('settings.densityComfortable')),
                  h('option', { value: 'compact' }, t('settings.densityCompact'))))),
            h('section', { className: 'dsv-settings-section' },
              h('h3', { className: 'dsv-settings-h3' }, h(Icon, { name: 'spark', size: 15 }), h('span', null, t('settings.brief'))),
              h('div', { className: 'dsv-setting-row is-column' },
                h('div', { className: 'dsv-setting-head' },
                  h('label', { className: 'dsv-setting-label', htmlFor: 'dsv-points' }, t('settings.briefPoints')),
                  h('span', { className: 'dsv-range-value' }, `${draft.briefPoints}`)),
                h('input', { id: 'dsv-points', type: 'range', className: 'dsv-range', min: 3, max: 12, step: 1, value: draft.briefPoints, onChange: (event) => set('briefPoints', Number(event.target.value)), 'aria-label': t('settings.briefPoints') }),
                h('div', { className: 'dsv-setting-hint' }, t('settings.briefPointsHint'))),
              h('div', { className: 'dsv-setting-row is-column' },
                h('div', { className: 'dsv-setting-head' },
                  h('label', { className: 'dsv-setting-label', htmlFor: 'dsv-turns' }, t('settings.briefTurns')),
                  h('span', { className: 'dsv-range-value' }, `${draft.briefTurns}`)),
                h('input', { id: 'dsv-turns', type: 'range', className: 'dsv-range', min: 2, max: 12, step: 1, value: draft.briefTurns, onChange: (event) => set('briefTurns', Number(event.target.value)), 'aria-label': t('settings.briefTurns') }),
                h('div', { className: 'dsv-setting-hint' }, t('settings.briefTurnsHint'))),
              h(Switch, { checked: draft.includeActionItems, onChange: (value) => set('includeActionItems', value), label: t('settings.includeActions'), hint: t('settings.includeActionsHint') }),
              h(Switch, { checked: draft.autoBrief, onChange: (value) => set('autoBrief', value), label: t('settings.autoBrief'), hint: t('settings.autoBriefHint') })),
            h('section', { className: 'dsv-settings-section' },
              h('h3', { className: 'dsv-settings-h3' }, h(Icon, { name: 'shield', size: 15 }), h('span', null, t('settings.cache'))),
              h('p', { className: 'dsv-settings-hint' }, t('settings.cacheInfo', { ttl })),
              h('div', { className: 'dsv-cache-facts' },
                h('span', null, t('settings.cacheSessions', { n: status?.cache?.sessions ?? 0 })),
                h('span', null, t('settings.cacheMessages', { n: status?.cache?.messages ?? 0 }))),
              h('div', { className: 'dsv-setting-row' },
                h('div', { className: 'dsv-setting-copy' }, h('div', { className: 'dsv-setting-hint' }, t('settings.clearCacheHint'))),
                h('button', { type: 'button', className: 'dsv-btn is-small', disabled: cacheBusy, onClick: clearCache }, cacheBusy ? h(Spinner, { size: 13 }) : h(Icon, { name: 'trash', size: 14 }), h('span', null, t('action.clearCache')))),
              h('p', { className: 'dsv-settings-hint' }, t('settings.envNote', { page: status?.config?.pageSize ?? 100, max: status?.config?.maxConversations ?? 100, timeout: Math.round((status?.config?.requestTimeoutMs ?? 20000) / 1000) }))),
            h('div', { className: 'dsv-settings-notes' },
              h('div', { className: 'dsv-inline-note is-soft' }, h(Icon, { name: 'shield', size: 15 }), h('span', null, t('settings.readOnlyNote'))),
              h('div', { className: 'dsv-inline-note is-soft' }, h(Icon, { name: 'info', size: 15 }), h('span', null, t('settings.securityNote'))))),
          h('div', { className: 'dsv-settings-foot' },
            h('div', { className: 'dsv-settings-foot-status' },
              saveError ? h('span', { className: 'dsv-foot-error', role: 'alert' }, h(Icon, { name: 'alert', size: 14 }), h('span', null, saveError)) : (dirty ? h('span', { className: 'dsv-foot-dirty' }, t('settings.unsaved')) : null)),
            h('div', { className: 'dsv-settings-foot-actions' },
              h('button', { type: 'button', className: 'dsv-btn is-ghost', onClick: onClose, disabled: saving }, t('action.cancel')),
              h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: save, disabled: saving || !dirty }, saving ? h(Spinner, { size: 14 }) : h(Icon, { name: 'save', size: 14 }), h('span', null, saving ? t('action.saving') : t('action.save')))))))
    }

    function ExportProgress({ t, exporting }) {
      const percent = exporting.total > 0 ? Math.min(100, Math.round((exporting.done / exporting.total) * 100)) : 0
      return h('div', { className: 'dsv-export-bar', role: 'status', 'aria-live': 'polite' },
        h('div', { className: 'dsv-export-copy' },
          h(Spinner, { size: 15 }),
          h('span', null, exporting.total > 0 ? t('export.progress', { done: Math.min(exporting.done + 1, exporting.total), total: exporting.total, title: exporting.title || '' }) : t('export.preparing'))),
        h('div', { className: 'dsv-export-track' }, h('div', { className: 'dsv-export-fill', style: { width: `${percent}%` } })))
    }

    function Toast({ toast }) {
      return h('div', { className: `dsv-toast is-${toast.tone ?? 'info'}`, role: 'status', 'aria-live': 'polite' },
        h(Icon, { name: toast.tone === 'warn' ? 'alert' : 'check', size: 15 }), h('span', null, toast.message))
    }

    function shiftHeadings(markdown, levels = 2) {
      const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
      let inCode = false
      let fence = ''
      return lines.map((line) => {
        const marker = /^\s*(```|~~~)/.exec(line)
        if (marker) {
          if (!inCode) { inCode = true; fence = marker[1] } else if (line.trim().startsWith(fence)) { inCode = false; fence = '' }
          return line
        }
        if (inCode) return line
        const heading = /^(\s{0,3})(#{1,6})(\s+.*)$/.exec(line)
        if (!heading) return line
        const depth = Math.min(6, heading[2].length + levels)
        return `${heading[1]}${'#'.repeat(depth)}${heading[3]}`
      }).join('\n')
    }

    const EMPTY_THREAD = {
      id: null, loading: false, error: null, conversation: null, messages: [], markdown: '',
      brief: null, briefMarkdown: '', briefLoading: false, briefError: null, totalMessages: 0,
    }

    function App({ ctx, t }) {
      const [localeId, setLocaleId] = useState(() => localeIdOf(ctx))
      const [phase, setPhase] = useState('boot')
      const [bootError, setBootError] = useState(null)
      const [bootTick, setBootTick] = useState(0)
      const [status, setStatus] = useState(null)
      const [prefs, setPrefs] = useState({ ...DEFAULT_PREFS })
      const [sessions, setSessions] = useState([])
      const [total, setTotal] = useState(0)
      const [hasMore, setHasMore] = useState(false)
      const [listState, setListState] = useState('idle')
      const [listError, setListError] = useState(null)
      const [query, setQuery] = useState('')
      const [selectedId, setSelectedId] = useState(null)
      const [thread, setThread] = useState({ ...EMPTY_THREAD })
      const [showThinking, setShowThinking] = useState(false)
      const [briefOpen, setBriefOpen] = useState(true)
      const [focusMessageIndex, setFocusMessageIndex] = useState(null)
      const [focusNonce, setFocusNonce] = useState(0)
      const [contentSearch, setContentSearch] = useState(null)
      const [settingsOpen, setSettingsOpen] = useState(false)
      const [mobileListOpen, setMobileListOpen] = useState(false)
      const [exporting, setExporting] = useState(null)
      const [toast, setToast] = useState(null)
      const [refreshing, setRefreshing] = useState(false)
      const [library, setLibrary] = useState(() => normalizeLibrary(null))
      const [classifyTarget, setClassifyTarget] = useState(null)
      const [categoryManagerOpen, setCategoryManagerOpen] = useState(false)

      const mountedRef = useRef(true)
      const toastTimerRef = useRef(null)
      const sessionsRef = useRef([])
      const selectedIdRef = useRef(null)
      const threadRef = useRef(thread)
      const prefsRef = useRef(prefs)
      const queryRef = useRef(query)
      const tRef = useRef(t)
      const localeRef = useRef(localeId)
      const threadSeqRef = useRef(0)
      const briefSeqRef = useRef(0)
      const searchSeqRef = useRef(0)
      const searchInputRef = useRef(null)
      const exportingRef = useRef(false)
      threadRef.current = thread
      prefsRef.current = prefs
      queryRef.current = query
      tRef.current = t
      localeRef.current = localeId
      sessionsRef.current = sessions
      selectedIdRef.current = selectedId

      useEffect(() => {
        const off = ctx.locale.subscribe?.(() => setLocaleId(localeIdOf(ctx)))
        return () => { try { off?.() } catch { /* already disposed */ } }
      }, [ctx])

      useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        }
      }, [])

      const showToast = useCallback((message, tone = 'info') => {
        if (!mountedRef.current) return
        setToast({ message, tone })
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        toastTimerRef.current = setTimeout(() => { if (mountedRef.current) setToast(null) }, 3600)
      }, [])

      const loadBriefFor = useCallback(async (id, seq, { force = false } = {}) => {
        if (!id) return
        const bseq = ++briefSeqRef.current
        setThread((previous) => (previous.id === id ? { ...previous, briefLoading: true, briefError: null } : previous))
        try {
          const data = await api('/brief', { id, force })
          if (!mountedRef.current || bseq !== briefSeqRef.current || seq !== threadSeqRef.current) return
          setThread((previous) => (previous.id === id ? {
            ...previous, brief: data.brief, briefMarkdown: data.markdown ?? '', briefLoading: false, briefError: null,
          } : previous))
        } catch (failure) {
          if (!mountedRef.current || bseq !== briefSeqRef.current || seq !== threadSeqRef.current) return
          setThread((previous) => (previous.id === id ? { ...previous, briefLoading: false, briefError: failure } : previous))
        }
      }, [])

      const openConversation = useCallback(async (id, { focus = null, force = false } = {}) => {
        if (!id) return
        threadSeqRef.current += 1
        const seq = threadSeqRef.current
        briefSeqRef.current += 1
        selectedIdRef.current = id
        setSelectedId(id)
        setMobileListOpen(false)
        setFocusMessageIndex(focus)
        setFocusNonce((value) => value + 1)
        const selected = sessionsRef.current.find((session) => session.id === id) ?? null
        setThread({
          ...EMPTY_THREAD, id, loading: true, conversation: selected,
          briefLoading: prefsRef.current.autoBrief === true,
        })
        try {
          const data = await api('/read', { id, full: true, force })
          if (!mountedRef.current || seq !== threadSeqRef.current) return
          setThread((previous) => (previous.id === id ? {
            ...previous,
            loading: false,
            error: null,
            conversation: data.conversation ?? previous.conversation,
            messages: Array.isArray(data.messages) ? data.messages : [],
            markdown: typeof data.markdown === 'string' ? data.markdown : '',
            totalMessages: data.totalMessages ?? data.messages?.length ?? 0,
            briefLoading: prefsRef.current.autoBrief === true && !previous.brief,
          } : previous))
          if (prefsRef.current.autoBrief) await loadBriefFor(id, seq, { force })
        } catch (failure) {
          if (!mountedRef.current || seq !== threadSeqRef.current) return
          setThread((previous) => (previous.id === id ? { ...previous, loading: false, error: failure, briefLoading: false } : previous))
        }
      }, [loadBriefFor])

      const loadList = useCallback(async ({ force = false, initial = false, silent = false } = {}) => {
        if (!silent) setListState('loading')
        setListError(null)
        try {
          const data = await api('/list', { limit: 100, force })
          if (!mountedRef.current) return null
          const items = Array.isArray(data.sessions) ? data.sessions : []
          sessionsRef.current = items
          setSessions(items)
          setTotal(Number.isFinite(data.total) ? data.total : items.length)
          setHasMore(data.hasMore === true)
          setListState('ready')
          setListError(null)
          try {
            const lib = await api('/library')
            if (mountedRef.current) setLibrary(normalizeLibrary(lib.library))
          } catch { /* classification stays at its last known local state */ }
          const stillThere = selectedIdRef.current && items.some((session) => session.id === selectedIdRef.current)
          if (initial || !stillThere) {
            if (items.length > 0) {
              await openConversation(items[0].id, { force })
            } else {
              selectedIdRef.current = null
              setSelectedId(null)
              threadSeqRef.current += 1
              briefSeqRef.current += 1
              setThread({ ...EMPTY_THREAD })
            }
          }
          return items
        } catch (failure) {
          if (!mountedRef.current) return null
          setListError(failure)
          setListState('error')
          if (failure?.code === 'NOT_CONFIGURED') setPhase('onboarding')
          return null
        }
      }, [openConversation])

      useEffect(() => {
        let cancelled = false
        setPhase('boot')
        setBootError(null)
        ;(async () => {
          try {
            const state = await api('/status')
            if (cancelled) return
            const normalized = { ...DEFAULT_PREFS, ...(state.preferences ?? {}) }
            setStatus(state)
            setPrefs(normalized)
            prefsRef.current = normalized
            setShowThinking(normalized.showThinking === true)
            if (state.connected !== true) { setPhase('onboarding'); return }
            setPhase('ready')
            await loadList({ force: true, initial: true })
          } catch (failure) {
            if (cancelled) return
            setBootError(failure)
            setPhase('bootError')
          }
        })()
        return () => { cancelled = true }
      }, [bootTick, loadList])

      const handleRefresh = useCallback(async () => {
        if (refreshing) return
        setRefreshing(true)
        try {
          await loadList({ force: true, silent: true })
          if (selectedIdRef.current) await openConversation(selectedIdRef.current, { force: true })
          const state = await api('/status')
          if (mountedRef.current) setStatus(state)
        } catch { /* the list/thread surfaces its own error */ }
        finally { if (mountedRef.current) setRefreshing(false) }
      }, [loadList, openConversation, refreshing])

      const handleQueryChange = useCallback((value) => {
        setQuery(value)
        setContentSearch((previous) => (previous && previous.query !== value.trim() ? null : previous))
      }, [])

      const runContentSearch = useCallback(async () => {
        const q = queryRef.current.trim()
        if (q === '') return
        const seq = ++searchSeqRef.current
        setContentSearch({ query: q, loading: true, result: null, error: null })
        try {
          const data = await api('/search', { query: q, limit: 20, maxScan: 30 })
          if (!mountedRef.current || seq !== searchSeqRef.current || queryRef.current.trim() !== q) return
          setContentSearch({ query: q, loading: false, result: data, error: null })
        } catch (failure) {
          if (!mountedRef.current || seq !== searchSeqRef.current || queryRef.current.trim() !== q) return
          setContentSearch({ query: q, loading: false, result: null, error: failure })
        }
      }, [])

      const clearContentSearch = useCallback(() => {
        searchSeqRef.current += 1
        setContentSearch(null)
      }, [])

      const handleSelect = useCallback((id, focus = null) => {
        setMobileListOpen(false)
        openConversation(id, { focus })
      }, [openConversation])

      const handleJumpToMessage = useCallback((index) => {
        if (index === null || index === undefined || !Number.isFinite(Number(index))) return
        setFocusMessageIndex(Number(index))
        setFocusNonce((value) => value + 1)
        setMobileListOpen(false)
        // Below the overlay breakpoint the card covers the reader; close it so
        // the highlighted message is actually visible after a citation jump.
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1100px)').matches) {
          setBriefOpen(false)
        }
      }, [])

      const handleRetryThread = useCallback(() => {
        const id = selectedIdRef.current
        if (id) openConversation(id, { force: true })
      }, [openConversation])

      const handleTokenUpdated = useCallback(async (nextStatus) => {
        const normalized = { ...DEFAULT_PREFS, ...(nextStatus?.preferences ?? prefsRef.current) }
        setStatus(nextStatus)
        setPrefs(normalized)
        prefsRef.current = normalized
        setShowThinking(normalized.showThinking === true)
        setPhase('ready')
        setSessions([])
        sessionsRef.current = []
        setTotal(0)
        setHasMore(false)
        selectedIdRef.current = null
        setSelectedId(null)
        threadSeqRef.current += 1
        briefSeqRef.current += 1
        setThread({ ...EMPTY_THREAD })
        setQuery('')
        setContentSearch(null)
        setMobileListOpen(false)
        showToast(tRef.current('toast.connected'))
        await loadList({ force: true, initial: true })
      }, [loadList, showToast])

      const handleTokenCleared = useCallback(async (nextStatus) => {
        setStatus(nextStatus)
        setSettingsOpen(false)
        setClassifyTarget(null)
        setCategoryManagerOpen(false)
        setSessions([])
        sessionsRef.current = []
        setTotal(0)
        setHasMore(false)
        selectedIdRef.current = null
        setSelectedId(null)
        threadSeqRef.current += 1
        briefSeqRef.current += 1
        setThread({ ...EMPTY_THREAD })
        setQuery('')
        setContentSearch(null)
        setMobileListOpen(false)
        showToast(tRef.current('toast.tokenCleared'))
        if (nextStatus?.connected === true) {
          setPhase('ready')
          await loadList({ force: true, initial: true })
        } else {
          setPhase('onboarding')
        }
      }, [loadList, showToast])

      const handlePrefsSaved = useCallback((next) => {
        const normalized = { ...DEFAULT_PREFS, ...(next ?? {}) }
        setPrefs(normalized)
        prefsRef.current = normalized
        setShowThinking(normalized.showThinking === true)
        setStatus((previous) => (previous ? { ...previous, preferences: normalized } : previous))
        showToast(tRef.current('toast.prefsSaved'))
        if (normalized.autoBrief && selectedIdRef.current && !threadRef.current.brief && !threadRef.current.briefLoading && !threadRef.current.error) {
          loadBriefFor(selectedIdRef.current, threadSeqRef.current)
        }
      }, [loadBriefFor, showToast])

      const handleClearCache = useCallback(async () => {
        try {
          await api('/cache/clear', {})
          const state = await api('/status')
          if (mountedRef.current) setStatus(state)
          showToast(tRef.current('toast.cacheCleared'))
        } catch (failure) {
          showToast(errorText(failure, tRef.current), 'warn')
        }
      }, [showToast])

      const handleCopyAll = useCallback(async () => {
        const current = threadRef.current
        if (!current.markdown) return
        const value = showThinking ? current.markdown : stripThinking(current.markdown)
        const ok = await copyText(value)
        showToast(tRef.current(ok ? 'toast.copied' : 'toast.copyFailed'), ok ? 'info' : 'warn')
      }, [showThinking, showToast])

      const handleCopyMessage = useCallback(async (message) => {
        const ok = await copyText(message?.text ?? '')
        showToast(tRef.current(ok ? 'toast.messageCopied' : 'toast.copyFailed'), ok ? 'info' : 'warn')
      }, [showToast])

      const handleCopyBrief = useCallback(async () => {
        const markdown = threadRef.current.briefMarkdown
        if (!markdown) return
        const ok = await copyText(markdown)
        showToast(tRef.current(ok ? 'toast.briefCopied' : 'toast.copyFailed'), ok ? 'info' : 'warn')
      }, [showToast])

      const handleExportBrief = useCallback(() => {
        const current = threadRef.current
        if (!current.briefMarkdown) return
        downloadFile(`${safeFilename(current.conversation?.title, tRef.current('export.conclusionSuffix'))}.md`, current.briefMarkdown, 'text/markdown')
        showToast(tRef.current('toast.exported'))
      }, [showToast])

      const exportAll = useCallback(async (kind) => {
        if (exportingRef.current) return
        const items = sessionsRef.current
        if (items.length === 0) { showToast(tRef.current('export.noSessions'), 'warn'); return }
        exportingRef.current = true
        const isMarkdown = kind === 'all-md'
        setExporting({ done: 0, total: items.length, title: items[0]?.title ?? '' })
        const results = []
        for (let index = 0; index < items.length; index += 1) {
          const session = items[index]
          if (mountedRef.current) setExporting({ done: index, total: items.length, title: session.title })
          try {
            const [read, brief] = await Promise.all([api('/read', { id: session.id, full: true }), api('/brief', { id: session.id })])
            results.push({ session, read, brief, error: null })
          } catch (failure) {
            results.push({ session, read: null, brief: null, error: errorText(failure, tRef.current) })
          }
          if (mountedRef.current) setExporting({ done: index + 1, total: items.length, title: session.title })
        }
        const skipped = results.filter((item) => item.error !== null).length
        try {
          if (isMarkdown) {
            const lines = []
            lines.push(`# ${tRef.current('export.mdTitle')}`)
            lines.push('')
            lines.push(`> ${tRef.current('export.mdMeta', { time: formatFullTime(Date.now(), localeRef.current), n: items.length })}`)
            lines.push('')
            lines.push(`## ${tRef.current('export.toc')}`)
            lines.push('')
            results.forEach((item, index) => { lines.push(`${index + 1}. ${item.session.title || tRef.current('list.noTitle')}`) })
            lines.push('')
            lines.push('---')
            lines.push('')
            for (let index = 0; index < results.length; index += 1) {
              const item = results[index]
              lines.push(`## ${index + 1}. ${item.session.title || tRef.current('list.noTitle')}`)
              lines.push('')
              if (item.error) {
                lines.push(`> ${tRef.current('export.skip', { message: item.error })}`)
                lines.push('')
                lines.push('---')
                lines.push('')
                continue
              }
              lines.push(`### ${tRef.current('export.conclusionSuffix')}`)
              lines.push('')
              lines.push(shiftHeadings(item.brief.markdown, 2))
              lines.push('')
              lines.push(`### ${tRef.current('export.currentSuffix')}`)
              lines.push('')
              const content = showThinking ? item.read.markdown : stripThinking(item.read.markdown)
              lines.push(shiftHeadings(content, 2))
              lines.push('')
              lines.push('---')
              lines.push('')
            }
            downloadFile(`deepseek-conversations-${dateStamp()}.md`, lines.join('\n'), 'text/markdown')
          } else {
            const payload = {
              exportedAt: new Date().toISOString(),
              source: 'chat.deepseek.com',
              tool: 'dsh-deepseek-viewer',
              notes: 'Read-only snapshot. The brief is locally extracted from the original text and does not call a model.',
              conversations: results.map((item) => {
                if (item.error) return { id: item.session.id, title: item.session.title, error: item.error }
                const messages = (item.read.messages ?? []).map((message) => {
                  if (showThinking) return message
                  const { thinking, ...rest } = message
                  return rest
                })
                return {
                  id: item.session.id, title: item.session.title, updatedAt: item.session.updatedAt,
                  url: item.read.conversation?.url, messages,
                  brief: item.brief.brief,
                }
              }),
            }
            downloadFile(`deepseek-conversations-${dateStamp()}.json`, JSON.stringify(payload, null, 2), 'application/json')
          }
          showToast(skipped > 0 ? tRef.current('toast.exportedWithSkips', { n: skipped }) : tRef.current('toast.exported'), skipped > 0 ? 'warn' : 'info')
        } catch (failure) {
          showToast(tRef.current('toast.exportFailed', { message: errorText(failure, tRef.current) }), 'warn')
        } finally {
          exportingRef.current = false
          if (mountedRef.current) setExporting(null)
        }
      }, [showThinking, showToast])

      const handleExport = useCallback(async (kind) => {
        if (kind === 'all-md' || kind === 'all-json') { await exportAll(kind); return }
        const current = threadRef.current
        if (!current.id || current.loading || current.error) return
        const title = current.conversation?.title ?? 'deepseek'
        try {
          if (kind === 'md') {
            const markdown = showThinking ? current.markdown : stripThinking(current.markdown)
            downloadFile(`${safeFilename(title, tRef.current('export.currentSuffix'))}.md`, markdown, 'text/markdown')
          } else {
            const messages = (current.messages ?? []).map((message) => {
              if (showThinking) return message
              const { thinking, ...rest } = message
              return rest
            })
            const payload = {
              exportedAt: new Date().toISOString(), source: 'chat.deepseek.com', tool: 'dsh-deepseek-viewer',
              notes: 'Read-only snapshot. The brief is locally extracted from the original text and does not call a model.',
              conversation: {
                id: current.id, title, updatedAt: current.conversation?.updatedAt ?? null,
                url: current.conversation?.url ?? null, messages,
                brief: current.brief ?? null,
              },
            }
            downloadFile(`${safeFilename(title, tRef.current('export.currentSuffix'))}.json`, JSON.stringify(payload, null, 2), 'application/json')
          }
          showToast(tRef.current('toast.exported'))
        } catch (failure) {
          showToast(tRef.current('toast.exportFailed', { message: errorText(failure, tRef.current) }), 'warn')
        }
      }, [exportAll, showThinking, showToast])

      const handleRetryBrief = useCallback(() => {
        if (selectedIdRef.current) loadBriefFor(selectedIdRef.current, threadSeqRef.current, { force: true })
      }, [loadBriefFor])

      const handleExtractBrief = useCallback(() => {
        if (selectedIdRef.current) loadBriefFor(selectedIdRef.current, threadSeqRef.current, { force: true })
      }, [loadBriefFor])

      const handleOpenSettings = useCallback(async () => {
        setSettingsOpen(true)
        try {
          const fresh = await api('/status')
          if (mountedRef.current) setStatus(fresh)
        } catch { /* the panel still works with the last known status */ }
      }, [])
      const closeSettings = useCallback(() => setSettingsOpen(false), [])
      const handleLibrarySaved = useCallback((next) => { setLibrary(normalizeLibrary(next)) }, [])
      const handleClassify = useCallback((session) => {
        if (!session || typeof session.id !== 'string') return
        setCategoryManagerOpen(false)
        setClassifyTarget(session)
      }, [])
      const handleManageCategories = useCallback(() => {
        setClassifyTarget(null)
        setCategoryManagerOpen(true)
      }, [])
      const handleOpenManagerFromClassify = useCallback(() => {
        setClassifyTarget(null)
        setCategoryManagerOpen(true)
      }, [])
      const closeClassify = useCallback(() => setClassifyTarget(null), [])
      const closeCategoryManager = useCallback(() => setCategoryManagerOpen(false), [])

      let statusKind = 'ok'
      let statusLabel = t('status.connected')
      if (phase === 'boot') { statusKind = 'loading'; statusLabel = t('status.loading') }
      else if (phase === 'bootError') { statusKind = 'error'; statusLabel = t('status.error') }
      else if (phase === 'onboarding') { statusKind = 'idle'; statusLabel = t('status.unconfigured') }
      else if (listState === 'error') { statusKind = 'error'; statusLabel = t('status.error') }
      else if (listState === 'loading' && sessions.length === 0) { statusKind = 'loading'; statusLabel = t('status.loading') }

      const selectedSession = selectedId ? sessions.find((session) => session.id === selectedId) ?? null : null
      const filteredCount = query.trim() === ''
        ? total
        : sessions.filter((session) => String(session.title).toLowerCase().includes(query.trim().toLowerCase())).length

      let body
      if (phase === 'boot') {
        body = h('div', { className: 'dsv-center-state', role: 'status', 'aria-live': 'polite' },
          h(Spinner, { size: 26 }), h('p', null, t('boot.loading')))
      } else if (phase === 'bootError') {
        body = h('div', { className: 'dsv-center-state' },
          h('div', { className: 'dsv-state-icon is-error' }, h(Icon, { name: 'alert', size: 26 })),
          h('h2', null, t('boot.errorTitle')),
          h('p', null, errorText(bootError, t)),
          h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: () => setBootTick((value) => value + 1) }, h(Icon, { name: 'refresh', size: 15 }), h('span', null, t('action.retry'))))
      } else if (phase === 'onboarding') {
        body = h(Onboarding, {
          t, status, onToast: showToast,
          onSuccess: async (nextStatus) => { await handleTokenUpdated(nextStatus) },
        })
      } else if (listState === 'error' && sessions.length === 0) {
        body = h('div', { className: 'dsv-center-state' },
          h('div', { className: 'dsv-state-icon is-error' }, h(Icon, { name: 'alert', size: 26 })),
          h('h2', null, t('list.errorTitle')),
          h('p', null, errorText(listError, t)),
          h('div', { className: 'dsv-state-actions' },
            h('button', { type: 'button', className: 'dsv-btn is-primary', onClick: handleOpenSettings }, h(Icon, { name: 'key', size: 15 }), h('span', null, t('action.connectNow'))),
            h('button', { type: 'button', className: 'dsv-btn', onClick: () => loadList({ force: true, initial: true }) }, h(Icon, { name: 'refresh', size: 15 }), h('span', null, t('action.retry')))))
      } else {
        body = h('div', { className: `dsv-workbench${mobileListOpen ? ' dsv-list-open' : ''}` },
          h(ConversationList, {
            t, localeId, sessions, total, hasMore, listState, listError, query, onQueryChange: handleQueryChange,
            selectedId, threadLoading: thread.loading, onSelect: handleSelect, onRetry: handleRefresh, onRefresh: handleRefresh,
            searchInputRef, contentSearch, onRunContentSearch: runContentSearch, onClearContentSearch: clearContentSearch,
            onCloseMobile: () => setMobileListOpen(false), onOpenSettings: handleOpenSettings,
            library, onClassify: handleClassify, onManageCategories: handleManageCategories,
          }),
          h(Reader, {
            t, localeId, thread, selectedSession, showThinking,
            onToggleThinking: () => setShowThinking((value) => !value),
            briefOpen, onToggleBrief: () => setBriefOpen((value) => !value),
            focusMessageIndex, focusNonce, onCopyAll: handleCopyAll, onCopyMessage: handleCopyMessage,
            onExport: handleExport, onRetry: handleRetryThread, onOpenSettings: handleOpenSettings,
            onOpenMobileList: () => setMobileListOpen(true), onRefresh: handleRefresh, exporting: exporting !== null,
            onClassify: handleClassify,
          }),
          briefOpen && !thread.error && thread.id !== null ? h(BriefPanel, {
            t, localeId, thread, briefOpen, onClose: () => setBriefOpen(false), onJumpToMessage: handleJumpToMessage,
            onCopyBrief: handleCopyBrief, onExportBrief: handleExportBrief, onExtractBrief: handleExtractBrief,
            onRetryBrief: handleRetryBrief, autoBrief: prefs.autoBrief, exporting: exporting !== null, onOpenSettings: handleOpenSettings,
          }) : null)
      }

      return h('div', { className: `dsv-root dsv-density-${prefs.density}${briefOpen ? ' dsv-has-brief' : ''}` },
        h('style', null, CSS),
        h('header', { className: 'dsv-topbar' },
          h('div', { className: 'dsv-brand' },
            h('span', { className: 'dsv-brand-tile' }, h(ViewerLogo, { size: 22 })),
            h('div', { className: 'dsv-brand-copy' },
              h('div', { className: 'dsv-brand-title' }, t('app.title')),
              h('div', { className: 'dsv-brand-sub' }, t('app.subtitle')))),
          h('div', { className: 'dsv-topbar-actions' },
            h('span', { className: `dsv-status-pill is-${statusKind}`, 'aria-live': 'polite' }, h('span', { className: 'dsv-status-dot' }), h('span', null, statusLabel)),
            phase === 'ready' || phase === 'bootError' ? h('button', {
              type: 'button', className: 'dsv-icon-btn dsv-refresh-btn', onClick: handleRefresh, disabled: refreshing || exporting !== null,
              title: t('action.refresh'), 'aria-label': t('action.refresh'),
            }, refreshing ? h(Spinner, { size: 16 }) : h(Icon, { name: 'refresh', size: 17 })) : null,
            h('button', { type: 'button', className: 'dsv-icon-btn', onClick: handleOpenSettings, title: t('action.settings'), 'aria-label': t('action.settings') }, h(Icon, { name: 'settings', size: 17 })))),
        body,
        settingsOpen ? h(SettingsPanel, {
          t, status, prefs, onClose: closeSettings, onSaved: handlePrefsSaved,
          onTokenUpdated: handleTokenUpdated, onTokenCleared: handleTokenCleared, onClearCache: handleClearCache, onToast: showToast,
        }) : null,
        classifyTarget ? h(ClassifyDialog, {
          t, localeId, target: classifyTarget, library, onClose: closeClassify, onSaved: handleLibrarySaved,
          onToast: showToast, onManage: handleOpenManagerFromClassify,
        }) : null,
        categoryManagerOpen ? h(CategoryManagerDialog, {
          t, library, onClose: closeCategoryManager, onSaved: handleLibrarySaved, onToast: showToast,
        }) : null,
        exporting ? h(ExportProgress, { t, exporting }) : null,
        toast ? h(Toast, { toast }) : null)
    }

    const CSS = `
.dsv-root{--dsv-bg:var(--dsw-alias-bg-base,#fff);--dsv-surface:var(--dsw-alias-bg-layer-1,#f7f8fa);--dsv-surface-2:var(--dsw-alias-bg-layer-2,#eef1f5);--dsv-text:var(--dsw-alias-label-primary,#1f2328);--dsv-muted:var(--dsw-alias-label-secondary,#68707d);--dsv-border:var(--dsw-alias-border-l1,rgba(15,23,42,.09));--dsv-border-2:var(--dsw-alias-border-l2,rgba(15,23,42,.16));--dsv-accent:var(--dsw-alias-brand-primary,#2f6fed);--dsv-success:var(--dsw-alias-state-success-primary,#16855b);--dsv-warn:var(--dsw-alias-state-warn-primary,#b26a00);--dsv-error:var(--dsw-alias-state-error-primary,#d33b3b);--dsv-hover:var(--dsw-alias-interactive-bg-hover,rgba(15,23,42,.045));--dsv-active:var(--dsw-alias-interactive-bg-active,rgba(15,23,42,.075));--dsv-overlay:var(--dsw-alias-bg-overlay,#fff);--dsv-shadow:0 10px 32px rgba(15,23,42,.15);--dsv-mono:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",Menlo,monospace;position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;min-width:0;overflow:hidden;background:var(--dsv-bg);color:var(--dsv-text);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left}
.dsv-root *,.dsv-root *::before,.dsv-root *::after{box-sizing:border-box}
.dsv-root button,.dsv-root input,.dsv-root select{font:inherit;color:inherit}
.dsv-root button{cursor:pointer}
.dsv-root button:disabled{cursor:default;opacity:.55}
.dsv-root :focus-visible{outline:2px solid var(--dsv-accent);outline-offset:2px}
.dsv-root ::selection{background:color-mix(in srgb,var(--dsv-accent) 24%,transparent)}
.dsv-icon{display:block;flex:none}
.dsv-spinner{display:inline-block;flex:none;border:2px solid color-mix(in srgb,currentColor 22%,transparent);border-top-color:currentColor;border-radius:50%;animation:dsv-spin .8s linear infinite}
@keyframes dsv-spin{to{transform:rotate(360deg)}}
@keyframes dsv-pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes dsv-toast-in{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translate(-50%,0)}}
.dsv-topbar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:14px;height:58px;padding:0 18px;border-bottom:1px solid var(--dsv-border);background:var(--dsv-bg)}
.dsv-brand{display:flex;align-items:center;gap:10px;min-width:0}
.dsv-brand-tile{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:11px;color:var(--dsv-accent);background:color-mix(in srgb,var(--dsv-accent) 11%,var(--dsv-bg));border:1px solid color-mix(in srgb,var(--dsv-accent) 18%,var(--dsv-border))}
.dsv-brand-tile.is-large{width:54px;height:54px;border-radius:16px}
.dsv-brand-copy{min-width:0}
.dsv-brand-title{font-size:15px;font-weight:680;line-height:1.3;letter-spacing:-.01em}
.dsv-brand-sub{font-size:11.5px;color:var(--dsv-muted);line-height:1.35;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsv-topbar-actions{display:flex;align-items:center;gap:5px;flex:none}
.dsv-status-pill{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;background:var(--dsv-surface);border:1px solid var(--dsv-border);font-size:12px;color:var(--dsv-muted);white-space:nowrap;margin-right:4px}
.dsv-status-pill.is-ok{color:var(--dsv-success)}
.dsv-status-pill.is-error{color:var(--dsv-error)}
.dsv-status-pill.is-loading{color:var(--dsv-accent)}
.dsv-status-dot{display:inline-block;flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}
.dsv-status-pill.is-loading .dsv-status-dot{animation:dsv-pulse 1.1s ease-in-out infinite}
.dsv-status-pill.is-idle{color:var(--dsv-muted)}
.dsv-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;padding:0;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--dsv-muted);transition:background .15s,color .15s,border-color .15s}
.dsv-icon-btn:hover{background:var(--dsv-hover);color:var(--dsv-text)}
.dsv-icon-btn:active{background:var(--dsv-active)}
.dsv-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border:1px solid var(--dsv-border-2);border-radius:9px;background:var(--dsv-bg);color:var(--dsv-text);font-size:13px;font-weight:550;line-height:1;white-space:nowrap;transition:background .15s,border-color .15s,color .15s}
.dsv-btn:hover{background:var(--dsv-hover)}
.dsv-btn.is-primary{background:var(--dsv-accent);border-color:var(--dsv-accent);color:#fff}
.dsv-btn.is-primary:hover{filter:brightness(1.06)}
.dsv-btn.is-ghost{border-color:transparent;background:transparent;color:var(--dsv-muted);padding:0 8px}
.dsv-btn.is-ghost:hover,.dsv-btn.is-ghost.is-active{background:var(--dsv-surface-2);color:var(--dsv-text)}
.dsv-btn.is-small{height:29px;padding:0 9px;font-size:12.5px;border-radius:8px}
.dsv-btn.is-danger{color:var(--dsv-error);border-color:color-mix(in srgb,var(--dsv-error) 35%,var(--dsv-border));background:transparent}
.dsv-btn.is-danger:hover{background:color-mix(in srgb,var(--dsv-error) 8%,transparent)}
.dsv-btn.is-danger.is-confirming{background:var(--dsv-error);border-color:var(--dsv-error);color:#fff}
.dsv-link-btn{border:0;background:transparent;padding:0;color:var(--dsv-accent);font-size:12px;line-height:1.4;text-decoration:none}
.dsv-link-btn:hover{text-decoration:underline}
.dsv-inline-link{display:inline-flex;align-items:center;gap:4px;color:var(--dsv-accent);text-decoration:none;font-size:12px;line-height:1.4}
.dsv-inline-link:hover{text-decoration:underline}
.dsv-pill{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:var(--dsv-surface-2);color:var(--dsv-muted);font-size:11px;font-weight:600;white-space:nowrap}
.dsv-pill.is-warn{color:var(--dsv-warn);background:color-mix(in srgb,var(--dsv-warn) 12%,transparent)}
.dsv-pill.is-accent{color:var(--dsv-accent);background:color-mix(in srgb,var(--dsv-accent) 10%,transparent)}
.dsv-inline-note{display:flex;align-items:flex-start;gap:6px;padding:8px 10px;border-radius:9px;font-size:12.2px;line-height:1.55}
.dsv-inline-note.is-soft{background:var(--dsv-surface);color:var(--dsv-muted);border:1px solid var(--dsv-border)}
.dsv-inline-note.is-warn{background:color-mix(in srgb,var(--dsv-warn) 10%,transparent);color:var(--dsv-warn)}
.dsv-center-state{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:40px;text-align:center;color:var(--dsv-muted);font-size:13.5px}
.dsv-center-state h2{margin:2px 0 0;font-size:18px;color:var(--dsv-text)}
.dsv-center-state p{margin:0;max-width:540px;line-height:1.65}
.dsv-state-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px}
.dsv-state-icon{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:13px;background:var(--dsv-surface-2);color:var(--dsv-muted)}
.dsv-state-icon.is-error{color:var(--dsv-error);background:color-mix(in srgb,var(--dsv-error) 10%,transparent)}
.dsv-state-icon.is-accent{color:var(--dsv-accent);background:color-mix(in srgb,var(--dsv-accent) 10%,transparent)}
.dsv-workbench{display:flex;position:relative;flex:1;min-height:0;min-width:0}
.dsv-list{display:flex;flex-direction:column;flex:0 0 232px;min-width:0;min-height:0;background:var(--dsv-surface);border-right:1px solid var(--dsv-border)}
.dsv-list-head{flex:none;display:flex;flex-direction:column;gap:8px;padding:14px 12px 10px;border-bottom:1px solid var(--dsv-border)}
.dsv-list-titlebar{display:flex;align-items:center;gap:7px;min-height:24px}
.dsv-list-title{margin:0;font-size:13px;font-weight:680;letter-spacing:.01em}
.dsv-list-count{font-size:11.5px;color:var(--dsv-muted);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsv-searchbox{position:relative;display:flex;align-items:center;color:var(--dsv-muted)}
.dsv-searchbox>.dsv-icon{position:absolute;left:10px;pointer-events:none}
.dsv-search-input{width:100%;height:36px;padding:0 32px 0 32px;border:1px solid var(--dsv-border);border-radius:10px;background:var(--dsv-bg);color:var(--dsv-text);font-size:13px;outline:none;transition:border-color .15s,box-shadow .15s}
.dsv-search-input::placeholder{color:var(--dsv-muted)}
.dsv-search-input:focus{border-color:var(--dsv-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsv-accent) 15%,transparent)}
.dsv-search-input::-webkit-search-cancel-button,.dsv-search-input::-webkit-search-decoration{-webkit-appearance:none;display:none}
.dsv-search-clear{position:absolute;right:3px;width:28px;height:28px}
.dsv-content-search-btn{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 9px;border:1px dashed var(--dsv-border-2);border-radius:8px;background:transparent;color:var(--dsv-accent);font-size:12.2px;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsv-content-search-btn:hover{background:color-mix(in srgb,var(--dsv-accent) 7%,transparent)}
.dsv-list-banner{display:flex;align-items:flex-start;gap:6px;padding:7px 8px;border-radius:8px;background:color-mix(in srgb,var(--dsv-error) 9%,transparent);color:var(--dsv-error);font-size:11.8px;line-height:1.45}
.dsv-list-banner span{flex:1;min-width:0;overflow-wrap:anywhere}
.dsv-list-banner-actions{display:flex;gap:12px;padding:0 2px}
.dsv-list-scroll{flex:1;min-height:0;overflow-y:auto;padding:8px 8px 16px}
.dsv-conv-list{display:flex;flex-direction:column;gap:2px}
.dsv-conv{display:block;width:100%;text-align:left;border:1px solid transparent;border-radius:11px;background:transparent;padding:10px 11px;color:var(--dsv-text);transition:background .15s,border-color .15s}
.dsv-conv:hover{background:var(--dsv-hover)}
.dsv-conv.is-active{background:var(--dsv-bg);border-color:var(--dsv-border-2);box-shadow:0 1px 3px rgba(15,23,42,.06)}
.dsv-conv-title{font-size:13.8px;font-weight:620;line-height:1.45;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.dsv-conv.is-active .dsv-conv-title{color:var(--dsv-text)}
.dsv-conv-meta{display:flex;align-items:center;gap:5px;margin-top:5px;color:var(--dsv-muted);font-size:11.5px;line-height:1.3}
.dsv-list-footnote{display:flex;align-items:flex-start;gap:5px;margin:8px 7px 0;color:var(--dsv-muted);font-size:11.2px;line-height:1.5}
.dsv-list-state{display:flex;flex-direction:column;align-items:center;gap:8px;padding:28px 14px;text-align:center;color:var(--dsv-muted);font-size:12.8px;line-height:1.55}
.dsv-state-title{margin:0;color:var(--dsv-text);font-size:13.8px;font-weight:640}
.dsv-state-text{margin:0;max-width:230px}
.dsv-list-skeleton{padding:8px 2px}
.dsv-skel-row{padding:11px 10px}
.dsv-skel-line{height:10px;border-radius:6px;background:var(--dsv-surface-2);margin-bottom:8px;animation:dsv-pulse 1.4s ease-in-out infinite}
.dsv-skel-line.is-wide{width:88%}.dsv-skel-line.is-mid{width:66%}.dsv-skel-line.is-short{width:42%;margin-bottom:0}.dsv-skel-line.is-avatar{width:28px;height:28px;border-radius:50%;margin-bottom:12px}
.dsv-search-results{display:flex;flex-direction:column}
.dsv-search-meta{padding:8px 8px 10px;border-bottom:1px dashed var(--dsv-border);margin-bottom:6px;display:flex;flex-direction:column;gap:5px}
.dsv-search-meta-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsv-search-kicker{font-size:12px;font-weight:680;letter-spacing:.02em}
.dsv-search-meta-line{font-size:11.6px;color:var(--dsv-muted);line-height:1.5}
.dsv-result-items{display:flex;flex-direction:column;gap:3px}
.dsv-result{display:block;width:100%;text-align:left;border:1px solid transparent;border-radius:10px;background:transparent;padding:9px 9px 10px;color:var(--dsv-text);transition:background .15s,border-color .15s}
.dsv-result:hover{background:var(--dsv-hover)}
.dsv-result.is-active{background:var(--dsv-bg);border-color:var(--dsv-border-2)}
.dsv-result-title{font-size:13.2px;font-weight:630;line-height:1.4;overflow-wrap:anywhere}
.dsv-result-snippet{font-size:12.2px;color:var(--dsv-muted);line-height:1.55;margin:4px 0 6px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.dsv-result-meta{display:flex;flex-wrap:wrap;align-items:center;gap:7px;font-size:11px;color:var(--dsv-muted)}
.dsv-result-badge{padding:1px 6px;border-radius:999px;background:var(--dsv-surface-2);color:var(--dsv-accent);font-weight:600}
.dsv-reader{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;min-height:0;position:relative;background:var(--dsv-bg)}
.dsv-reader-head{flex:none;padding:16px 18px 11px;border-bottom:1px solid var(--dsv-border);background:var(--dsv-bg)}
.dsv-reader-titlerow{display:flex;align-items:flex-start;gap:9px;min-width:0}
.dsv-reader-titles{flex:1 1 240px;min-width:0}
.dsv-reader-title{margin:0;font-size:19px;font-weight:680;line-height:1.36;letter-spacing:-.012em;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dsv-reader-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:6px;color:var(--dsv-muted);font-size:11.8px;line-height:1.4}
.dsv-reader-meta>span{display:inline-flex;align-items:center;gap:4px}
.dsv-reader-toolbar{display:flex;align-items:center;gap:4px;margin-top:7px;min-width:0}
.dsv-reader-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:3px;flex:1;min-width:0}
.dsv-reader-actions .dsv-btn.is-ghost{height:30px;padding:0 5px;font-size:12.3px;gap:4px}
.dsv-reader-scroll{flex:1;min-height:0;overflow-y:auto;padding:22px 20px 36px;scrollbar-gutter:stable}
.dsv-messages{width:100%;max-width:880px;margin:0 auto}
.dsv-msg{margin-bottom:22px;padding:2px 6px;border-radius:12px;scroll-margin-top:20px;transition:background .2s,box-shadow .2s}
.dsv-msg.is-focus{background:color-mix(in srgb,var(--dsv-accent) 6%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsv-accent) 26%,transparent)}
.dsv-msg-head{display:flex;align-items:center;gap:7px;min-height:24px;margin-bottom:6px;color:var(--dsv-muted);font-size:11.8px}
.dsv-msg-avatar{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:8px;background:color-mix(in srgb,var(--dsv-accent) 10%,var(--dsv-bg));color:var(--dsv-accent)}
.dsv-msg-avatar.is-user{background:var(--dsv-surface-2);color:var(--dsv-muted)}
.dsv-msg-role{font-size:12.5px;font-weight:660;color:var(--dsv-text)}
.dsv-msg-time{font-size:11.3px;color:var(--dsv-muted)}
.dsv-msg-spacer{flex:1}
.dsv-msg-copy{width:26px;height:26px;opacity:.55}
.dsv-msg-copy:hover,.dsv-msg-copy:focus-visible{opacity:1}
.dsv-msg-body{font-size:14.3px;line-height:1.72;color:var(--dsv-text);overflow-wrap:anywhere;min-width:0}
.dsv-msg.is-user .dsv-msg-body{display:inline-block;max-width:100%;padding:10px 14px;border:1px solid var(--dsv-border);border-radius:14px;background:var(--dsv-surface)}
.dsv-msg.is-assistant .dsv-msg-body{padding:0 2px}
.dsv-msg-empty{margin:0;color:var(--dsv-muted);font-style:italic;font-size:13px}
.dsv-density-compact .dsv-msg{margin-bottom:15px}
.dsv-density-compact .dsv-msg-body{font-size:13.5px;line-height:1.62}
.dsv-density-compact .dsv-reader-scroll{padding-top:16px}
.dsv-thinking{margin:0 0 8px;border:1px solid var(--dsv-border);border-radius:11px;background:var(--dsv-surface);overflow:hidden}
.dsv-thinking-toggle{display:flex;align-items:center;gap:6px;width:100%;padding:7px 10px;border:0;background:transparent;color:var(--dsv-muted);font-size:11.8px;line-height:1.4;text-align:left}
.dsv-thinking-toggle:hover{background:var(--dsv-hover)}
.dsv-thinking-count{margin-left:auto;font-size:11px;color:var(--dsv-muted);flex:none}
.dsv-thinking-body{padding:8px 12px 11px;border-top:1px dashed var(--dsv-border);color:var(--dsv-muted);font-size:12.4px;line-height:1.65}
.dsv-rot-open{transform:rotate(180deg)}.dsv-rot-closed{transform:rotate(0)}
.dsv-thinking-toggle>.dsv-icon:first-child{transition:transform .15s}
.dsv-endnote{display:flex;align-items:center;gap:10px;margin:28px 0 8px;color:var(--dsv-muted);font-size:11.2px;text-align:center}
.dsv-endnote-line{flex:1;height:1px;background:var(--dsv-border)}
.dsv-reader-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:44px 24px;text-align:center;color:var(--dsv-muted);position:relative}
.dsv-empty-art{display:grid;place-items:center;width:78px;height:78px;border-radius:22px;background:var(--dsv-surface);border:1px solid var(--dsv-border);color:var(--dsv-accent);margin-bottom:8px}
.dsv-reader-empty h2{margin:0;font-size:18px;font-weight:670;color:var(--dsv-text)}
.dsv-reader-empty p{margin:0;max-width:430px;font-size:13.2px;line-height:1.65}
.dsv-empty-mobile-list{position:absolute;left:14px;top:14px}
.dsv-reader-loading{padding:4px 0}
.dsv-loading-label{display:flex;align-items:center;gap:8px;color:var(--dsv-muted);font-size:12.5px;margin-bottom:18px}
.dsv-msg-skeleton{padding:2px 4px 20px}
.dsv-reader-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;max-width:560px;margin:56px auto 0;padding:0 12px;text-align:center;color:var(--dsv-muted);font-size:13.2px;line-height:1.65}
.dsv-reader-state h2{margin:2px 0 0;font-size:17px;color:var(--dsv-text)}
.dsv-reader-state p{margin:0}
.dsv-md{min-width:0;overflow-wrap:anywhere}
.dsv-md>:first-child{margin-top:0}.dsv-md>:last-child{margin-bottom:0}
.dsv-md-p{margin:0 0 .72em;line-height:1.72}
.dsv-md-heading{margin:1.05em 0 .42em;font-weight:670;line-height:1.4;letter-spacing:-.005em}
.dsv-md h3{font-size:1.12em}.dsv-md h4{font-size:1.04em}.dsv-md h5,.dsv-md h6{font-size:1em}
.dsv-md-list{margin:.35em 0 .78em;padding-left:1.35em}
.dsv-md-list li{margin:.22em 0;line-height:1.68}
.dsv-md-task{list-style:none;display:flex;align-items:flex-start;gap:7px;margin-left:-1.15em}
.dsv-md-task input{margin-top:.36em;accent-color:var(--dsv-accent)}
.dsv-md-quote{margin:.55em 0;padding:2px 0 2px 12px;border-left:3px solid var(--dsv-border-2);color:var(--dsv-muted)}
.dsv-md-inline-code{padding:1px 4px;border:1px solid var(--dsv-border);border-radius:5px;background:var(--dsv-surface-2);font:12.5px/1.45 var(--dsv-mono);overflow-wrap:anywhere}
.dsv-md-codeblock{margin:.65em 0;border:1px solid var(--dsv-border);border-radius:10px;background:var(--dsv-surface);overflow:hidden}
.dsv-md-code-lang{padding:5px 11px;border-bottom:1px solid var(--dsv-border);color:var(--dsv-muted);font:11px/1.4 var(--dsv-mono);letter-spacing:.02em}
.dsv-md-codeblock pre{margin:0;padding:10px 12px;overflow-x:auto;font:12.3px/1.58 var(--dsv-mono);color:var(--dsv-text);tab-size:2}
.dsv-md-codeblock code{font:inherit;background:transparent;border:0;padding:0}
.dsv-md-table-wrap{margin:.65em 0;overflow-x:auto;border:1px solid var(--dsv-border);border-radius:9px}
.dsv-md-table{width:100%;border-collapse:collapse;font-size:11.9px;line-height:1.5}
.dsv-md-table th,.dsv-md-table td{padding:5px 7px;border-bottom:1px solid var(--dsv-border);border-right:1px solid var(--dsv-border);text-align:left;vertical-align:top}
.dsv-md-table th{font-weight:650;background:var(--dsv-surface)}
.dsv-md-table tr:last-child td{border-bottom:0}
.dsv-md-table th:last-child,.dsv-md-table td:last-child{border-right:0}
.dsv-md a{color:var(--dsv-accent);text-decoration:underline;text-underline-offset:2px}
.dsv-md strong{font-weight:660}
.dsv-md em{font-style:italic}
.dsv-md-hr{margin:1em 0;border:0;border-top:1px solid var(--dsv-border)}
.dsv-brief{display:flex;flex-direction:column;flex:0 0 288px;min-width:0;min-height:0;background:var(--dsv-surface);border-left:1px solid var(--dsv-border)}
.dsv-brief.is-collapsed{display:none}
.dsv-brief-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 12px 11px 15px;border-bottom:1px solid var(--dsv-border)}
.dsv-brief-heading{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}
.dsv-brief-title{font-size:14px;font-weight:680;letter-spacing:.005em}
.dsv-brief-head-actions{display:flex;align-items:center;gap:1px;flex:none}
.dsv-brief-scroll{flex:1;min-height:0;overflow-y:auto;padding:14px 14px 96px}
.dsv-brief-loading{padding:4px 1px}
.dsv-brief-skel.is-card{height:94px;border-radius:12px;background:var(--dsv-surface-2);margin:8px 0 14px;animation:dsv-pulse 1.4s ease-in-out infinite}
.dsv-brief-state{display:flex;flex-direction:column;align-items:center;gap:9px;padding:34px 8px;text-align:center;color:var(--dsv-muted);font-size:12.6px;line-height:1.6}
.dsv-brief-state h3{margin:2px 0 0;font-size:14px;color:var(--dsv-text)}
.dsv-brief-state p{margin:0;max-width:270px}
.dsv-brief-stats{font-size:11.2px;color:var(--dsv-muted);margin:0 0 9px;letter-spacing:.01em}
.dsv-conclusion-card{border:1px solid color-mix(in srgb,var(--dsv-accent) 26%,var(--dsv-border));border-radius:13px;background:var(--dsv-bg);padding:12px 13px 11px}
.dsv-conclusion-label{display:flex;align-items:center;gap:5px;color:var(--dsv-accent);font-size:11.2px;font-weight:680;letter-spacing:.025em;margin-bottom:5px}
.dsv-conclusion-text{margin:0;font-size:13.7px;line-height:1.66;font-weight:550;color:var(--dsv-text);overflow-wrap:anywhere}
.dsv-conclusion-text.is-muted{color:var(--dsv-muted);font-weight:400;font-size:12.6px}
.dsv-basis-btn{display:inline-flex;align-items:center;gap:2px;margin-top:7px;border:0;background:transparent;padding:0;color:var(--dsv-accent);font-size:11.2px;line-height:1.3}
.dsv-basis-btn:hover{text-decoration:underline}
.dsv-brief-section{margin-top:16px}
.dsv-brief-h3{margin:0 0 7px;font-size:12.2px;font-weight:680;letter-spacing:.01em;color:var(--dsv-text)}
.dsv-points{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.dsv-points li{display:flex;align-items:flex-start;gap:7px;font-size:12.5px;line-height:1.58;color:var(--dsv-text)}
.dsv-point-num{flex:none;width:19px;padding-top:1px;color:var(--dsv-accent);font:650 10.5px/1.6 var(--dsv-mono)}
.dsv-point-text{min-width:0;overflow-wrap:anywhere}
.dsv-actions-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.dsv-actions-list li{display:flex;align-items:flex-start;gap:7px;font-size:12.4px;line-height:1.55;color:var(--dsv-text);overflow-wrap:anywhere}
.dsv-action-box{display:grid;place-items:center;flex:none;width:16px;height:16px;margin-top:2px;border:1px solid var(--dsv-border-2);border-radius:5px;color:var(--dsv-accent)}
.dsv-qa-list{display:flex;flex-direction:column;gap:11px}
.dsv-qa{border-left:2px solid var(--dsv-border-2);padding-left:10px}
.dsv-qa-question{display:flex;align-items:flex-start;gap:6px;width:100%;padding:0;border:0;background:transparent;color:var(--dsv-text);font-size:12.5px;font-weight:640;line-height:1.5;text-align:left}
.dsv-qa-question:hover{color:var(--dsv-accent)}
.dsv-qa-index{display:grid;place-items:center;flex:none;width:18px;height:18px;margin-top:1px;border-radius:6px;background:var(--dsv-surface-2);color:var(--dsv-accent);font-size:10px;font-weight:680}
.dsv-qa-qtext{flex:1;min-width:0;overflow-wrap:anywhere}
.dsv-qa-arrow{flex:none;margin-top:2px;color:var(--dsv-muted)}
.dsv-qa-answer{margin-top:5px;padding-left:24px;color:var(--dsv-muted);font-size:12.2px;line-height:1.6}
.dsv-qa-conclusion{margin:0;color:var(--dsv-text);font-size:12.25px;line-height:1.6;overflow-wrap:anywhere}
.dsv-qa-conclusion.is-muted{color:var(--dsv-muted)}
.dsv-qa-points,.dsv-qa-actions{margin:4px 0 0;padding-left:1.15em;font-size:11.8px;line-height:1.55;color:var(--dsv-muted)}
.dsv-qa-points li,.dsv-qa-actions li{margin:2px 0;overflow-wrap:anywhere}
.dsv-brief-muted{margin:10px 0 0;font-size:11.8px;line-height:1.55;color:var(--dsv-muted)}
.dsv-brief-footnote{margin:15px 0 0;padding-top:10px;border-top:1px dashed var(--dsv-border);font-size:11px;line-height:1.55;color:var(--dsv-muted)}
.dsv-brief-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}
.dsv-menu-wrap{position:relative;display:inline-flex}
.dsv-caret{margin-left:-2px}
.dsv-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:24;display:flex;flex-direction:column;gap:2px;min-width:246px;padding:6px;border:1px solid var(--dsv-border-2);border-radius:12px;background:var(--dsv-overlay);box-shadow:var(--dsv-shadow)}
.dsv-menu-item{display:flex;align-items:center;gap:8px;width:100%;padding:8px 9px;border:0;border-radius:8px;background:transparent;color:var(--dsv-text);font-size:12.6px;line-height:1.4;text-align:left;white-space:nowrap}
.dsv-menu-item:hover{background:var(--dsv-hover)}
.dsv-menu-sep{height:1px;margin:4px 2px;background:var(--dsv-border)}
.dsv-scroll-page{flex:1;min-height:0;overflow-y:auto;padding:16px 22px 36px}
.dsv-onboard{display:flex;flex-direction:column;gap:11px;max-width:880px;margin:0 auto}
.dsv-onboard-hero{display:flex;align-items:flex-start;gap:15px}
.dsv-eyebrow{font-size:10.8px;font-weight:720;letter-spacing:.14em;color:var(--dsv-accent);margin-bottom:3px}
.dsv-onboard-title{margin:2px 0 5px;font-size:clamp(21px,2.4vw,27px);line-height:1.2;font-weight:710;letter-spacing:-.018em}
.dsv-onboard-lead{margin:0;max-width:780px;font-size:13px;line-height:1.62;color:var(--dsv-muted)}
.dsv-steps{border:1px solid var(--dsv-border);border-radius:16px;background:var(--dsv-surface);padding:1px 16px}
.dsv-step{display:flex;align-items:flex-start;gap:11px;padding:11px 0;border-bottom:1px solid var(--dsv-border)}
.dsv-step:last-child{border-bottom:0}
.dsv-step-num{display:grid;place-items:center;flex:none;width:27px;height:27px;margin-top:1px;border:1.5px solid var(--dsv-accent);border-radius:50%;color:var(--dsv-accent);font-size:12px;font-weight:700}
.dsv-step-body{flex:1;min-width:0}
.dsv-step-title{margin:1px 0 3px;font-size:14.2px;font-weight:660;line-height:1.32}
.dsv-step-text{margin:0 0 6px;font-size:12.5px;line-height:1.58;color:var(--dsv-muted)}
.dsv-step-alt{margin:6px 0 0;font-size:11.6px;color:var(--dsv-muted);line-height:1.55}
.dsv-snippet{display:flex;align-items:center;gap:8px;padding:5px 6px 5px 10px;border:1px solid var(--dsv-border);border-radius:10px;background:var(--dsv-bg)}
.dsv-snippet code{flex:1;min-width:0;overflow-x:auto;white-space:nowrap;font:12px/1.5 var(--dsv-mono);color:var(--dsv-text);padding:2px 0}
.dsv-token-form{display:flex;flex-direction:column;gap:7px}
.dsv-field-label{font-size:12.2px;font-weight:640;color:var(--dsv-text)}
.dsv-token-input-row{position:relative;display:flex;align-items:center;width:100%}
.dsv-input{width:100%;height:40px;padding:0 12px;border:1px solid var(--dsv-border-2);border-radius:10px;background:var(--dsv-bg);color:var(--dsv-text);font-size:13.2px;outline:none;transition:border-color .15s,box-shadow .15s}
.dsv-input::placeholder{color:var(--dsv-muted);opacity:.85}
.dsv-input:focus{border-color:var(--dsv-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsv-accent) 15%,transparent)}
.dsv-token-input{padding-right:40px;font-family:var(--dsv-mono);font-size:12.4px}
.dsv-token-input-row.has-error .dsv-input{border-color:var(--dsv-error)}
.dsv-token-eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:32px;height:32px}
.dsv-form-error{display:flex;align-items:flex-start;gap:6px;color:var(--dsv-error);font-size:12.1px;line-height:1.5}
.dsv-form-actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:2px}
.dsv-form-hint{flex:1;min-width:170px;font-size:11.7px;line-height:1.55;color:var(--dsv-muted)}
.dsv-privacy-card{border:1px solid var(--dsv-border);border-radius:14px;background:var(--dsv-surface);padding:13px 15px}
.dsv-privacy-head{display:flex;align-items:center;gap:6px;font-size:12.8px;margin-bottom:7px}
.dsv-privacy-list{margin:0;padding-left:1.15em;display:flex;flex-direction:column;gap:5px;color:var(--dsv-muted);font-size:12.1px;line-height:1.62}
.dsv-settings-layer{position:absolute;inset:0;z-index:30;display:flex;justify-content:flex-end;background:var(--dsw-alias-bg-mask-1,rgba(10,15,25,.36));backdrop-filter:blur(2px)}
.dsv-settings-panel{display:flex;flex-direction:column;width:min(490px,100%);height:100%;background:var(--dsv-bg);border-left:1px solid var(--dsv-border-2);box-shadow:var(--dsv-shadow);outline:none}
.dsv-settings-head{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:17px 17px 13px 19px;border-bottom:1px solid var(--dsv-border)}
.dsv-settings-head-copy{min-width:0}
.dsv-settings-eyebrow{display:flex;align-items:center;gap:5px;color:var(--dsv-accent);font-size:10.7px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.dsv-settings-head h2{margin:5px 0 4px;font-size:18px;font-weight:680;letter-spacing:-.01em}
.dsv-settings-head p{margin:0;color:var(--dsv-muted);font-size:12.1px;line-height:1.55}
.dsv-settings-scroll{flex:1;min-height:0;overflow-y:auto;padding:2px 19px 18px}
.dsv-settings-section{padding:15px 0 16px;border-bottom:1px solid var(--dsv-border)}
.dsv-settings-h3{display:flex;align-items:center;gap:6px;margin:0 0 10px;font-size:12.8px;font-weight:680;color:var(--dsv-text)}
.dsv-settings-hint{margin:6px 0;color:var(--dsv-muted);font-size:11.8px;line-height:1.6}
.dsv-settings-subhead{margin:12px 0 6px;color:var(--dsv-text);font-size:12.1px;font-weight:600;line-height:1.5}
.dsv-token-status{display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border:1px solid var(--dsv-border);border-radius:10px;background:var(--dsv-surface);margin-bottom:7px}
.dsv-token-status .dsv-status-dot{margin-top:5px;color:var(--dsv-muted)}
.dsv-token-status .dsv-status-dot.is-on{color:var(--dsv-success)}
.dsv-token-status-copy{display:flex;flex-direction:column;gap:2px;font-size:11.8px;line-height:1.5;color:var(--dsv-muted);min-width:0}
.dsv-token-status-copy strong{font-size:12.4px;color:var(--dsv-text);font-weight:640}
.dsv-token-clear-row{margin-top:9px}
.dsv-setting-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:9px 0}
.dsv-setting-row.is-column{flex-direction:column;align-items:stretch;gap:6px}
.dsv-setting-copy{min-width:0}
.dsv-setting-label{display:block;font-size:12.6px;font-weight:630;line-height:1.45;color:var(--dsv-text)}
.dsv-setting-hint{margin-top:2px;font-size:11.6px;line-height:1.55;color:var(--dsv-muted)}
.dsv-setting-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dsv-switch{display:flex;align-items:center;flex:none;width:38px;height:22px;padding:2px;border:1px solid var(--dsv-border-2);border-radius:999px;background:var(--dsv-surface-2);transition:background .16s,border-color .16s}
.dsv-switch-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsv-bg);box-shadow:0 1px 2px rgba(15,23,42,.22);transition:transform .16s}
.dsv-switch.is-on{background:var(--dsv-accent);border-color:var(--dsv-accent)}
.dsv-switch.is-on .dsv-switch-thumb{transform:translateX(16px);background:#fff}
.dsv-select{width:100%;height:36px;padding:0 9px;border:1px solid var(--dsv-border-2);border-radius:9px;background:var(--dsv-bg);color:var(--dsv-text);font-size:12.7px}
.dsv-range{width:100%;margin:2px 0;accent-color:var(--dsv-accent)}
.dsv-range-value{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:22px;padding:0 7px;border-radius:999px;background:var(--dsv-surface-2);color:var(--dsv-accent);font-size:11.5px;font-weight:670}
.dsv-cache-facts{display:flex;flex-direction:column;gap:2px;padding:7px 9px;margin:7px 0 4px;border:1px dashed var(--dsv-border);border-radius:8px;background:var(--dsv-surface);color:var(--dsv-muted);font-size:11.6px;line-height:1.55}
.dsv-settings-notes{display:flex;flex-direction:column;gap:7px;padding-top:13px}
.dsv-settings-foot{flex:none;display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:9px;padding:11px 19px;border-top:1px solid var(--dsv-border);background:var(--dsv-bg)}
.dsv-settings-foot-status{min-width:0;flex:0 1 auto}
.dsv-foot-error{display:inline-flex;align-items:flex-start;gap:5px;color:var(--dsv-error);font-size:11.8px;line-height:1.45}
.dsv-foot-dirty{color:var(--dsv-warn);font-size:11.8px}
.dsv-settings-foot-actions{display:flex;align-items:center;gap:7px;margin-left:0}
.dsv-export-bar{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:26;display:flex;flex-direction:column;gap:7px;width:min(520px,calc(100% - 32px));padding:10px 12px;border:1px solid var(--dsv-border-2);border-radius:13px;background:var(--dsv-overlay);box-shadow:var(--dsv-shadow);font-size:12.2px;color:var(--dsv-text)}
.dsv-export-copy{display:flex;align-items:center;gap:7px;min-width:0;line-height:1.45}
.dsv-export-copy span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsv-export-track{height:4px;border-radius:999px;background:var(--dsv-surface-2);overflow:hidden}
.dsv-export-fill{height:100%;border-radius:999px;background:var(--dsv-accent);transition:width .2s}
.dsv-toast{position:absolute;left:50%;top:68px;transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:6px;max-width:calc(100% - 40px);padding:8px 14px;border-radius:999px;background:var(--dsw-alias-label-primary,#1f2328);color:var(--dsv-bg);font-size:12.3px;line-height:1.4;box-shadow:var(--dsv-shadow);pointer-events:none;animation:dsv-toast-in .18s ease-out}
.dsv-toast.is-warn{background:var(--dsv-warn);color:#fff}
.dsv-mobile-only{display:none!important}
.dsv-conv-item{position:relative}
.dsv-conv-item .dsv-conv{padding-right:34px}
.dsv-conv-meta{flex-wrap:wrap;row-gap:2px}
.dsv-conv-pin{display:inline-flex;align-items:center;gap:2px;color:var(--dsv-accent);font-weight:650}
.dsv-conv-cat{display:inline-block;max-width:104px;padding:1px 6px;border-radius:999px;background:var(--dsv-surface-2);color:var(--dsv-muted);font-size:10.3px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.dsv-conv-classify{position:absolute;top:7px;right:5px;display:inline-flex;align-items:center;justify-content:center;width:27px;height:27px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsv-muted);opacity:.55;transition:opacity .15s,background .15s,color .15s}
.dsv-conv-item:hover .dsv-conv-classify,.dsv-conv-classify:focus-visible{opacity:1;background:var(--dsv-surface-2);color:var(--dsv-text)}
.dsv-conv-classify:hover{color:var(--dsv-accent)}
.dsv-conv-groups{display:flex;flex-direction:column;gap:2px}
.dsv-group{display:flex;flex-direction:column;gap:1px}
.dsv-group+.dsv-group{margin-top:4px}
.dsv-group-head{display:flex;align-items:center;gap:5px;width:100%;min-height:29px;padding:4px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsv-muted);font-size:11.4px;font-weight:680;line-height:1.4;text-align:left;letter-spacing:.01em}
.dsv-group-head:hover{background:var(--dsv-hover);color:var(--dsv-text)}
.dsv-group-head.is-pinned{color:var(--dsv-accent);background:color-mix(in srgb,var(--dsv-accent) 6%,transparent)}
.dsv-group-head.is-category{color:var(--dsv-text)}
.dsv-group-head>*{flex:none}
.dsv-group-head>.dsv-group-name{flex:1;min-width:0;font-size:11.5px;font-weight:640;color:var(--dsv-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsv-group-head.is-pinned>.dsv-group-name{color:var(--dsv-accent);font-weight:680}
.dsv-group-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--dsv-surface-2);color:var(--dsv-muted);font-size:10px;font-weight:650}
.dsv-group-head.is-pinned .dsv-group-count{background:color-mix(in srgb,var(--dsv-accent) 12%,transparent);color:var(--dsv-accent)}
.dsv-group-head .dsv-rot-open,.dsv-group-head .dsv-rot-closed{color:var(--dsv-muted)}
.dsv-dialog-layer{position:absolute;inset:0;z-index:36;display:flex;align-items:center;justify-content:center;padding:22px;overflow-y:auto;background:var(--dsw-alias-bg-mask-1,rgba(10,15,25,.4));backdrop-filter:blur(2px)}
.dsv-dialog{display:flex;flex-direction:column;width:100%;max-height:calc(100% - 16px);overflow:hidden;background:var(--dsv-bg);border:1px solid var(--dsv-border-2);border-radius:16px;box-shadow:0 18px 60px rgba(15,23,42,.28)}
.dsv-dialog-head{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:15px 15px 12px 18px;border-bottom:1px solid var(--dsv-border)}
.dsv-dialog-heading{display:flex;align-items:flex-start;gap:10px;min-width:0}
.dsv-dialog-icon{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:10px;background:color-mix(in srgb,var(--dsv-accent) 11%,var(--dsv-bg));color:var(--dsv-accent)}
.dsv-dialog-heading-copy{min-width:0}
.dsv-dialog-heading-copy h2{margin:0 0 4px;font-size:16.5px;font-weight:690;line-height:1.35}
.dsv-dialog-heading-copy p{margin:0;font-size:12.1px;line-height:1.55;color:var(--dsv-muted)}
.dsv-dialog-body{flex:1;min-height:0;overflow-y:auto;padding:13px 18px 15px}
.dsv-dialog-foot{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:10px 18px;border-top:1px solid var(--dsv-border);background:var(--dsv-bg)}
.dsv-dialog-foot-spacer{flex:1}
.dsv-dialog-foot-hint{flex:1;min-width:150px;font-size:11.3px;line-height:1.45;color:var(--dsv-muted)}
.dsv-dialog-error{margin-top:10px}
.dsv-classify-target{padding:9px 11px;margin-bottom:8px;border:1px solid var(--dsv-border);border-radius:10px;background:var(--dsv-surface)}
.dsv-classify-target-title{font-size:13.3px;font-weight:650;line-height:1.45;overflow-wrap:anywhere}
.dsv-classify-target-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:5px;color:var(--dsv-muted);font-size:11.3px}
.dsv-classify-pin{margin-bottom:8px;padding-bottom:2px;border-bottom:1px solid var(--dsv-border)}
.dsv-classify-pin .dsv-setting-row{padding:6px 0}
.dsv-radio-list{display:flex;flex-direction:column;gap:1px;max-height:205px;overflow-y:auto;margin:5px 0 10px;padding:5px;border:1px solid var(--dsv-border);border-radius:10px;background:var(--dsv-surface)}
.dsv-radio-row{display:flex;align-items:center;gap:7px;min-height:33px;padding:5px 8px;border-radius:7px;font-size:12.5px;line-height:1.4;cursor:pointer}
.dsv-radio-row:hover{background:var(--dsv-hover)}
.dsv-radio-row.is-selected{background:color-mix(in srgb,var(--dsv-accent) 9%,transparent);color:var(--dsv-text)}
.dsv-radio-row input{flex:none;margin:0;accent-color:var(--dsv-accent)}
.dsv-radio-row>.dsv-icon{color:var(--dsv-muted)}
.dsv-radio-text{min-width:0;overflow-wrap:anywhere}
.dsv-classify-new{display:flex;flex-direction:column;gap:4px}
.dsv-classify-new .dsv-input{height:36px;font-size:12.5px}
.dsv-cat-create{display:flex;align-items:center;gap:7px;margin-bottom:10px}
.dsv-cat-create .dsv-input{flex:1;min-width:0;height:36px;font-size:12.5px}
.dsv-cat-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:26px 14px;text-align:center;color:var(--dsv-muted);font-size:12.4px;line-height:1.55}
.dsv-cat-empty p{margin:0;max-width:360px}
.dsv-cat-list{display:flex;flex-direction:column;gap:1px}
.dsv-cat-row{border-radius:8px;padding-top:1px;padding-bottom:1px}
.dsv-cat-row:hover{background:var(--dsv-hover)}
.dsv-cat-main{display:flex;align-items:center;gap:6px;min-height:36px;padding:2px 3px 2px 7px}
.dsv-cat-main>.dsv-icon{flex:none;color:var(--dsv-muted)}
.dsv-cat-name{flex:1;min-width:0;font-size:12.5px;font-weight:600;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsv-cat-count{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:20px;height:19px;padding:0 6px;border-radius:999px;background:var(--dsv-surface-2);color:var(--dsv-muted);font-size:10.3px}
.dsv-cat-actions{display:flex;align-items:center;gap:1px;flex:none}
.dsv-cat-actions .dsv-icon-btn{width:28px;height:28px}
.dsv-cat-actions .dsv-btn.is-small{height:28px;padding:0 6px;font-size:11.2px;border-radius:7px}
.dsv-cat-actions .dsv-btn.is-danger.is-confirming{max-width:128px;white-space:normal;line-height:1.2;text-align:left}
.dsv-cat-editing{display:flex;align-items:center;gap:6px;padding:3px 3px 3px 6px}
.dsv-cat-edit-input{flex:1;min-width:0;height:33px!important;font-size:12.2px}
@media (max-width:1180px){.dsv-list{flex-basis:218px}.dsv-brief{flex-basis:274px}.dsv-reader-head{padding-left:15px;padding-right:15px}.dsv-reader-scroll{padding-left:16px;padding-right:16px}}
@media (max-width:1100px){
  .dsv-brief{position:absolute;top:0;right:0;bottom:0;z-index:16;width:min(360px,94vw);flex-basis:auto;box-shadow:-10px 0 32px rgba(15,23,42,.16)}
  .dsv-brief.is-collapsed{display:none}
  .dsv-brand-sub{display:none}
}
@media (max-width:760px){
  .dsv-mobile-only{display:inline-flex!important}
  .dsv-topbar{height:52px;padding:0 11px}
  .dsv-status-pill{margin-right:0;padding:0 8px}
  .dsv-list{position:absolute;inset:0 auto 0 0;z-index:20;display:none;width:min(86vw,320px);flex-basis:auto;box-shadow:12px 0 34px rgba(15,23,42,.2)}
  .dsv-workbench.dsv-list-open .dsv-list{display:flex}
  .dsv-reader-head{padding:11px 13px 9px}
  .dsv-reader-titlerow{flex-wrap:wrap}
  .dsv-reader-actions{width:100%;padding-left:2px}
  .dsv-reader-title{font-size:17px}
  .dsv-reader-scroll{padding:15px 13px 28px}
  .dsv-msg{margin-bottom:18px;padding:2px 2px}
  .dsv-msg-body{font-size:14px}
  .dsv-scroll-page{padding:14px 12px 32px}
  .dsv-onboard-hero{gap:11px}
  .dsv-brand-tile.is-large{width:44px;height:44px;border-radius:13px}
  .dsv-onboard-title{font-size:22px}
  .dsv-steps{padding:2px 13px}
  .dsv-step{gap:10px;padding:14px 0}
  .dsv-snippet{flex-wrap:wrap}
  .dsv-snippet code{flex-basis:100%;white-space:normal;overflow-wrap:anywhere}
  .dsv-settings-panel{width:100%;border-left:0}
  .dsv-reader-empty{padding:36px 16px}
  .dsv-menu{right:auto;left:0;min-width:230px}
  .dsv-dialog-layer{padding:10px}
  .dsv-dialog{max-height:calc(100% - 6px);border-radius:14px}
  .dsv-dialog-head{padding:12px 11px 10px 13px}
  .dsv-dialog-body{padding:11px 13px 13px}
  .dsv-dialog-foot{padding:9px 13px}
  .dsv-cat-main{gap:4px;padding-left:4px}
  .dsv-cat-actions .dsv-btn.is-small span{display:none}
  .dsv-cat-actions .dsv-btn.is-small{width:28px;padding:0;justify-content:center}
  .dsv-cat-actions .dsv-btn.is-danger.is-confirming{width:auto;max-width:112px}
  .dsv-cat-actions .dsv-btn.is-danger.is-confirming span{display:inline}
}
@media (prefers-reduced-motion:reduce){.dsv-root *,.dsv-root *::before,.dsv-root *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'deepseek-viewer: locale dictionaries')
      const t = ctx.locale.bind(NS)
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 4,
        label: () => t('nav.title'),
        locale: NS,
      }, (owner = {}) => h(ViewerLogo, { size: owner.size ?? 18, active: owner.active === true })))
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, () => h(App, { ctx, t })))
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
