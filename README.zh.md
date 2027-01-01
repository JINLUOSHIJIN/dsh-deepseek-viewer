# DeepSeek 对话（dsh-deepseek-viewer）

> **1.2.0（2027-01-01）兼容性更新**：`engines.dsh` 扩展为 `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`，覆盖 0.3.0-rc.1 起的 0.3.x、0.4.0-rc.1 至 0.4.1-alpha.1 以及后续 0.4.x 正式版。既有 25 项测试通过；1.1.0 的运行时验证范围与限制见下方兼容性章节。

把 [chat.deepseek.com](https://chat.deepseek.com) 的网页对话**只读**地带进 DeepSeek Harness（DSH）：在侧边栏工作台里搜索、阅读原文与思考过程，生成带消息出处的结论卡，导出 Markdown / JSON；同时给 DSH Agent 四个只读工具，让它直接引用你的 DeepSeek 网页对话。

![DeepSeek 对话工作台](docs/screenshots/workbench.webp)

> 截图来自本仓库的本地 mock 合成数据，并已裁剪掉宿主侧栏、浏览器界面、账号信息与第三方桌面挂件，不包含任何真实账号内容。

## 功能

- **只读工作台**：侧边栏面板「DeepSeek 对话」提供会话列表、标题过滤、正文全文检索、三栏阅读、思考过程折叠、结论卡、复制、单会话 / 全部会话 Markdown + JSON 导出。
- **匿名模式（默认开启）**：未配置令牌时也可打开工作台并尝试公开网页接口（不发送 `Authorization` 请求头）；接口要求登录时保留匿名状态，并在错误页/设置中引导连接 `userToken`。需要强制令牌时可在配置里设 `allowAnonymous: false`。
- **DSH 主动读取**：插件向 DSH 系统上下文注入一条只读能力说明。当你提到“我的 DeepSeek 对话 / DeepSeek 上聊过的内容 / 帮我找某段对话 / 那里的结论”等，DSH 会直接调用 `deepseek_viewer_search/list/read/brief`，把读到的内容用于回答，不需要你再提供链接或全文。未连接时会引导你到侧边栏自行连接，不会在聊天里索要令牌。
- **带出处的结论卡**：一句话结论、核心要点、下一步/待办、问答脉络，每条都标注来源消息序号，可点击跳回原文。**纯本地确定性抽取，不调用额外模型、不上传内容**。
- **置顶优先与持久化**：原站 `pinned` 会话自动同步保存并排在最前（标「原站」）；也可以本地置顶任意会话（标「我的」）。原站取消置顶或会话滑出最近 100 条后，保存的置顶仍会保留并可读取。
- **分级分类**：最多 4 级的自定义分类树（如 `工作/DSH/插件`）；在「分类与置顶」弹窗里选择或直接输入新路径，在「管理分类」里添加子级、重命名、删除。列表按「置顶 → 分类树 → 未分类」分组，可折叠；置顶会话保留分类标签。
- **四个只读 Agent 工具**：`deepseek_viewer_list`、`deepseek_viewer_search`、`deepseek_viewer_read`、`deepseek_viewer_brief`；可用标题 / id / 会话链接读取，支持分页与有界输出。

| 置顶与分类分组 | 分类与置顶 |
| --- | --- |
| ![置顶与分类](docs/screenshots/pinned-categories.webp) | ![分类与置顶弹窗](docs/screenshots/classify-dialog.webp) |

| 全文检索 | 管理分类 |
| --- | --- |
| ![全文检索](docs/screenshots/search.webp) | ![管理分类](docs/screenshots/category-manager.webp) |

## 安装

声明支持 DSH 范围 `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`（0.3.0-rc.1 起的 0.3.x、0.4.0-rc.1 至 0.4.1-alpha.1，以及后续 0.4.x 正式版；基线已在 0.3.0-rc.4 与 0.4.0-rc.1 上做过运行时验证）。插件是纯 ESM，无第三方运行时依赖、无构建步骤、无原生模块；通常几秒内装好。

### 在 DSHM 平板应用的插件市场安装

DSHM 的「插件」页有三个标签：**我的**、**插件市场**、**发现**。其中：

- **插件市场**是内置的 **dshmarket**（DSHM 平板的安装通道，走端侧安装队列）——**推荐在这里安装**。
- **发现**是 DSH 官方的 Discover 页面，它的 **「索引源」只接受格式 1 的插件市场索引（`format: 1`）**，和 dshmarket 的「插件目录」不是同一种文件。把 `dshmarket-catalog.json` 加进「发现 → 索引源」会报 `$: format must be 1`；那是加错了位置/文件。

**方式 A（推荐）：在「插件市场」= dshmarket 里添加自定义目录**

> 自定义目录需要 dshmarket ≥ 1.78.0（DSHM 1.2.2 是较新的版本，通常已满足；若市场里没有「插件目录」设置，请先在市场里更新 dshmarket）。

1. 打开 DSHM → **插件** → 点顶部的 **插件市场** 标签（dshmarket 自己的页面，**不是**顶部的「发现」标签）。
2. 在插件市场内打开 **设置 → 高级 → 插件目录（Plugin catalogs）→ 添加目录**。
3. 填入本仓库的 **dshmarket 目录**地址（三选一，优先 Raw；不可达时换 jsDelivr）：

   ```text
   https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/dshmarket-catalog.json
   https://gcore.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/dshmarket-catalog.json
   https://cdn.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/dshmarket-catalog.json
   ```

   > **缓存提示**：`raw.githubusercontent.com` 是权威最新版本；jsDelivr / Gcore 的 `@main` 地址有 CDN 缓存，刚发布后可能仍返回旧版本（例如仍显示 1.0.0 和旧宿主要求）。本版本请优先用 Raw，或使用上面带 `@v1.1.0` 的版本化镜像（已实测返回 1.1.0）。

4. 保存后，在插件市场自己的搜索/发现区（不是顶部的「发现」标签）搜索 **DeepSeek 对话**（或 `dsh-deepseek-viewer`），点安装，按提示重启 DSHM。目录来源会显示为「DeepSeek 对话」。

**方式 B：就想用顶部「发现 → 索引源」时，用格式 1 索引**

保留你截图里的界面也可以：先删掉「索引源」里那两条 `dshmarket-catalog.json`，改加本仓库的 **DSH 格式 1 索引**：

```text
https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/index.json
https://gcore.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/index.json
https://cdn.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/index.json
```

> 同样请优先用 Raw；`@main` 镜像在发布后可能短暂滞后，`@v1.1.0` 已实测返回 1.1.0（`engines.dsh: ^0.3.0-rc.4 || ^0.4.0-rc.1`）。

`index.json` 已通过 DSH `0.3.0-rc.4` 与 `0.4.0-rc.1` 的 `parseMarketIndex` 校验（`format: 1`、`dsh-deepseek-viewer@1.1.0`、git commit 固定）。保存后「发现」里应能看到 **DeepSeek 对话** 卡片。注意：官方「发现」的安装走 DSH 自身的插件管理器；在 DSHM 平板端若安装阶段报错，请改用方式 A（DSHM 平板支持的安装通道是 dshmarket 的端侧安装队列）。

**方式 C：公共目录（收录后）**

本仓库已向 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 提交收录（[PR #28492](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/28492)）；合并后可直接在 DSHM 的插件市场公共目录搜索 **DeepSeek 对话**，无需自定义目录。该目录的收录规则要求仓库创建满 24 小时，因此新仓库的收录 PR 会等这个条件自动满足后再合并（合并前请使用方式 A）。

**方式 D：在 DSHM 的插件安装入口粘贴 GitHub 源**

```text
github:JINLUOSHIJIN/dsh-deepseek-viewer
```

**方式 E：下载 Release 压缩包手动安装**

从 [Releases](https://github.com/JINLUOSHIJIN/dsh-deepseek-viewer/releases) 下载 `dsh-deepseek-viewer-1.1.0.tgz`，在 DSH / DSHM 的插件安装入口选择本地包，或：

```bash
dsh plugin --profile web add ./dsh-deepseek-viewer-1.1.0.tgz
```

### 在桌面 DSH / 其他 DSH 宿主安装

```bash
dsh plugin --profile web add github:JINLUOSHIJIN/dsh-deepseek-viewer
```

或从本仓库安装（本地目录）：

```bash
dsh plugin --profile web add ./dsh-deepseek-viewer
```

安装后在 DSH 侧边栏打开 **DeepSeek 对话**。**DSHM / DSH 兼容性说明**：1.2.0 声明支持 DSH `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`——覆盖 0.3.0-rc.1 起的 0.3.x、0.4.0-rc.1 至 0.4.1-alpha.1 与后续 0.4.x 正式版。1.1.0 的运行时验证在 DSH 0.3.0-rc.4 与 0.4.0-rc.1 上完成；更宽的区间属于兼容声明扩展并保留现有测试通过，不代表区间内每个版本都逐版实机验证。

## 首次连接（约 1 分钟）

1. 在浏览器新标签打开并登录 `chat.deepseek.com`（插件不会读取或保存你的密码）。
2. 打开该页面的 DevTools → Console，运行下面的脚本（或在 Application → Local Storage → `chat.deepseek.com` 中复制 `userToken` 的值）：

   ```js
   copy(JSON.parse(localStorage.userToken).value)
   ```

3. 回到 DSH → 侧边栏 **DeepSeek 对话**，把内容粘贴到 **DeepSeek 网页 userToken** 输入框，点击 **连接并验证**。验证成功才会保存。

> **令牌安全**：`userToken` 等同你的 DeepSeek 网页登录态。只把它粘贴到插件输入框，**不要发到聊天、截图、Issue 或任何公开位置**。如果不慎暴露，请在 `chat.deepseek.com` 退出登录并重新登录来轮换，再用新令牌在插件设置里更新。插件不会在工具结果、页面状态、日志、提示词、导出或配置中回显令牌；没有让模型读写令牌的工具；系统提示也明确要求 Agent 不要向你索要在聊天里粘贴的令牌。

## 使用

### 工作台

- **找会话**：左上搜索框按标题即时过滤；按 Enter 搜索最近会话正文，结果可跳转到对应消息并高亮。
- **阅读**：Markdown 标题、列表、表格、引用、代码块、行内代码会安全渲染；可切换显示思考过程。链接仅允许 `http(s):` / `mailto:`。
- **置顶与分类**：
  - 点会话行右侧文件夹按钮，或阅读区工具栏的「分类」，打开「分类与置顶」：切换置顶、选择已有分类，或输入新路径（如 `工作/DSH`，保存时自动创建并归入）。
  - 列表标题栏的文件夹按钮打开「管理分类」：新建根/子分类、重命名（子分类与归属一起迁移）、删除（相关会话回未分类）。
  - 列表顺序：**置顶 → 分类树 → 未分类**。置顶组始终最前；带分类的置顶行显示分类标签。点击分组标题可折叠。
- **结论卡**：右侧自动生成一句话结论、核心要点、下一步/待办与问答脉络；点「依据：消息 #N」跳到原文。可在设置里调整要点数、问答条数、是否提炼待办、是否自动提炼。
- **导出**：当前或全部会话，Markdown 或 JSON（可含结论卡）。全部导出逐个读取会话并显示进度；失败的会话会跳过并提示。
- **设置**：默认显示思考、阅读密度、要点数、问答条数、是否自动提炼、更新令牌、断开连接、清除缓存。偏好与分类分别保存在本机（见下文）。

### 让 DSH 直接读取你的 DeepSeek 对话

已连接后，直接对 DSH 说需要的内容即可，例如：

- “帮我找 DeepSeek 上聊备份方案的那段对话，并总结结论。”
- “用我 DeepSeek 里关于这个项目的讨论回答。”
- “把最近那篇 DeepSeek 对话的待办列出来。”

DSH 会按需调用 `deepseek_viewer_list/search`、再 `read/brief`，把这些内容用于回答。如果模型没有主动触发，可以点名：“调用 deepseek_viewer_search 搜一下 `备份`”。工具只读，不会发送、删除或修改 DeepSeek 网页端的任何内容。

四个工具也可被同一 DSH 中其他能使用全局工具的 Agent（例如 Aurabot 的主人会话）调用；群聊访客是否可用取决于其自身的工具白名单。其他插件可通过只读服务 `ctx.get('deepseekViewer')` 调用 `status / listConversations / searchConversations / readConversation / briefConversation / libraryState`。

## 数据与安全

- **只读**：只请求 `GET /api/v0/chat_session/fetch_page` 与 `GET /api/v0/chat/history_messages`，不会调用发送、删除、重命名或继续对话接口。
- **令牌**：保存在 DSH 凭据库（默认引用名 `DEEPSEEK_WEB_TOKEN`，可通过配置 `credentialRef` 修改），或由同名环境变量提供；只发送到配置的 `baseUrl`（默认 `https://chat.deepseek.com`）。仅页面密码输入框可写入令牌；没有 set-token 工具；状态接口只返回 `configured / writable / source` 等元数据；错误按实际令牌与 `Bearer …` 模式脱敏。
- **对话内容**：只在 Host 内存缓存（默认 60 秒 TTL、40 个会话 LRU），不写磁盘；导出由浏览器保存到你选择的位置。
- **本机数据文件**：
  - `$DSH_HOME/cache/deepseek-viewer/preferences.json`：阅读与提炼偏好。
  - `$DSH_HOME/data/deepseek-viewer/library.json`：分类路径、分类归属、置顶标记，以及置顶会话的标题/更新时间/是否原站置顶快照。**不含消息正文，不含令牌**。删除该文件可重置分类/置顶（不会影响 DeepSeek 账号；原站置顶会在下次读取时重新同步）。
- **路由**：Web 路由 `/__deepseek-viewer/*` 只接受回环 Host 与同源请求（`dsh-app:` 或同一回环 authority）；跨站请求返回 403；请求体上限 64 KiB。
- **隐私边界**：置顶快照会把标题存在本机数据目录；如果标题本身敏感，请自行评估是否使用置顶。插件不会上传这些数据到第三方。
- **非官方接口**：`chat.deepseek.com` 的网页接口可能随 DeepSeek 更新而失效；使用网页登录态取数请自行确认符合其服务条款。本插件与 DeepSeek 官方无关。
- **内容边界**：只解析文本与思考内容；图片、附件和联网搜索结果正文不解析；`INCOMPLETE` 回复会标注并保留已有文本。网页端目前最多返回最近 100 个会话（`has_more` 会提示）；更早会话暂无法翻页。
- **结论卡**是抽取式启发式，适合快速把握与追溯，不等同于语义推理；复杂问题请让 Agent 调用 `read` 阅读原文后再分析。

## 配置参考

`cordis.patch.yml` 可调 Host 参数：`credentialRef`、`baseUrl`、`allowAnonymous`（默认 `true`，允许在没有令牌时尝试网页公开接口）、`pageSize`（2–100，默认 100）、`maxConversations`（默认 100）、`requestTimeoutMs`、`cacheTtlMs`、`maxCacheEntries`、`maxResponseBytes`、`maxHistoryChars`、`maxToolChars`、`briefMaxTurns`。

匿名模式会省略 Authorization 请求头。DeepSeek 网页接口允许匿名访问时，插件可直接读取公开内容。接口要求登录时，工作台会保留匿名状态并提示连接令牌。登录流程始终在 `chat.deepseek.com` 完成，插件不会接触密码。

`pageSize` 不能设为 1：实时接口会以 HTTP 200 + `biz_code=1 / "illegal count"` 拒绝 `count=1`，因此默认与验证均使用 `count=20` 或更大值。

## 测试与验证

DSH 0.3.0-rc.4 / 0.4.0-rc.1 兼容性验证记录（Windows / Web profile，Node 24）：

- **25 项 Host 自动化测试全部通过**：`node --test --test-concurrency=1 test/*.test.mjs`。覆盖令牌解析、归一化、HTTP/业务错误脱敏、结论抽取、目录/读取/搜索/偏好、路由与工具、分类树 CRUD/级联迁移、置顶持久化/本地覆盖/损坏文件回退、匿名模式状态与请求头，以及 **`client-bundle.test.mjs` 对 `client.js` 的 `__ModuleLoader__.load({ id: 'dsh-deepseek-viewer', factory })` 注册与注入契约**（此类错误曾导致 DSH 插件页报 `loaded without registering`，现已用测试防回归）。
- 本地 mock 的 UI 端到端走查（合成数据）：连接、三栏阅读、Markdown 表格/代码、思考过程、结论卡与引用跳转、全文检索、设置、导出、置顶分组、分类创建/归并/子级/重命名/删除、本地置顶与分类标签。公开截图来自这一组合成数据。
- **DSH 0.4.0-rc.1 兼容性实测（1.0.1 时完成）**：在独立 DSH_HOME 中安装 0.4.0-rc.1 并以 mock API 加载插件；旧 `^0.3.0-rc.4` 会被宿主以引擎不兼容跳过，将范围改为 `^0.3.0-rc.4 || ^0.4.0-rc.1` 后成功加载。Host：`/status`（凭据 env 来源）、`/list`（4 个 mock 会话、置顶优先）、`/library`（2 条原站置顶快照）均正常；用户界面：侧边栏入口与三栏工作台（置顶/其他会话、阅读区、结论卡）完整渲染。**未改动运行时代码**。1.1.0 的匿名模式/客户端语法修复未在 0.4 宿主上重跑完整回归，仅保留引擎范围并共用同一 `__ModuleLoader__` 注册契约。
- **1.1.0 修复**：补齐登录引导新增段落缺失的括号，`client.js` 恢复合法语法并重新通过 `__ModuleLoader__` 注册；新增客户端 bundle 契约测试。多版本兼容范围保持不变（DSH 0.3.0-rc.4 / 0.4.0-rc.1）。
- 真实 `chat.deepseek.com` 接口的读取、业务错误映射与置顶同步曾在开发阶段验证；本公开仓库不包含任何真实账号数据、令牌、会话标题或原始验证日志。
- **未验证 / 限制**：HarmonyOS / DSHM 平板真机安装与交互未实测；已实测的宿主版本为 DSH 0.3.0-rc.4 与 0.4.0-rc.1，其他版本（如 0.4.0-rc.2 / 0.4.1）未单独验证；未在 QQ 等外部渠道做 Aurabot 端到端回归；未做真实账号的完整导出逐字核对。

## 许可与致谢

MIT License，见 [LICENSE](LICENSE)。DeepSeek、DeepSeek Harness 与相关标识归其各自所有者；本插件是独立社区项目，不代表官方背书。

- 问题反馈：[GitHub Issues](https://github.com/JINLUOSHIJIN/dsh-deepseek-viewer/issues)
- 更新记录：[CHANGELOG.md](CHANGELOG.md)
- 架构说明：[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
