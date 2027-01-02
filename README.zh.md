# DeepSeek Chat Viewer（dsh-deepseek-viewer）

在 **DeepSeek Harness（DSH）** 中只读浏览 [chat.deepseek.com](https://chat.deepseek.com) 对话的工作台与四个只读 Agent 工具：搜索与阅读对话（含思考内容）、生成带引用的结论卡片、导出 Markdown / JSON、置顶重要对话并按分类树管理。

[English README](./README.md)

![DeepSeek 对话工作台](docs/screenshots/workbench.webp)

> 截图使用仓库内的合成模拟数据，仅裁剪插件面板区域，不包含真实账号内容。

## 功能特性

- **只读工作台**：侧栏「DeepSeek 对话」提供目录、标题筛选、全文搜索、三栏阅读器、思考内容展开、结论卡片、复制，以及单条/全部对话的 Markdown 与 JSON 导出。
- **匿名模式（默认开启）**：无令牌时也可尝试通过公开 Web 端点启动；上游要求登录时保持匿名状态并引导连接令牌。设置 `allowAnonymous: false` 可强制需要令牌。
- **Agent 主动读取**：向 DSH 系统上下文注入简短只读能力说明。提到 DeepSeek 网页对话或结论时，DSH 可直接调用 `deepseek_viewer_search / list / read / brief`，无需粘贴链接或全文。
- **带引用的结论卡片**：底线、要点、下一步与问答链路，每条都可跳转到来源消息。本地确定性抽取，不额外调用模型，不上传内容。
- **置顶优先与本地持久化**：上游置顶对话始终排在最前；本地置顶在取消上游置顶或对话移出最近 100 条后仍保留。
- **层级分类**：最多四级（如 `Work/DSH/Plugins`），可在分类时内联创建，也可在「管理分类」中新增子级、重命名并迁移、删除回未分类。
- **四个只读 Agent 工具**：`deepseek_viewer_list`、`deepseek_viewer_search`、`deepseek_viewer_read`、`deepseek_viewer_brief`。

| 置顶与分类 | 分类与置顶 |
| --- | --- |
| ![置顶与分类](docs/screenshots/pinned-categories.webp) | ![分类对话框](docs/screenshots/classify-dialog.webp) |
| **全文搜索** | **管理分类** |
| ![全文搜索](docs/screenshots/search.webp) | ![分类管理](docs/screenshots/category-manager.webp) |

## 安装

要求 DSH `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`。纯 ESM，无第三方运行时依赖、无构建步骤、无原生模块。

```sh
# 从 GitHub 安装（桌面 DSH / 其他 DSH 宿主）
dsh plugin --profile web add github:JINLUOSHIJIN/dsh-deepseek-viewer

# 从 GitHub Release 预构建包安装
dsh plugin --profile web add https://github.com/JINLUOSHIJIN/dsh-deepseek-viewer/releases/download/v1.2.0/dsh-deepseek-viewer-1.2.0.tgz
```

**DSHM 平板（插件市场 / dshmarket）**

- 在 **插件市场 → 设置 → 高级 → 插件目录** 中添加自定义目录：
  `https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/dshmarket-catalog.json`
- 或在 **发现 → 索引源** 中添加格式 1 索引：
  `https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/index.json`

安装后，在 DSH 侧栏打开 **DeepSeek 对话**。

## 连接

1. 在浏览器登录 `chat.deepseek.com`。
2. 在开发者工具 Console 运行以下代码（或从 Application → Local Storage → `chat.deepseek.com` 复制 `userToken`）：

   ```js
   copy(JSON.parse(localStorage.userToken).value)
   ```

3. 在 **DeepSeek 对话** 中将值粘贴到 **DeepSeek 网页 userToken**，点击 **连接并验证**。令牌验证通过后才会保存。

> **令牌安全**：`userToken` 等同于你的 DeepSeek 网页登录态，只应粘贴到插件密码框，不要发到聊天、截图或 issue 中。若已泄露，请在 `chat.deepseek.com` 退出并重新登录以轮换令牌。

## 使用

- **查找与阅读**：输入标题即时筛选；按 Enter 对消息正文进行全文搜索；在阅读器中查看标题、列表、表格、引用、代码块与可选思考内容。
- **整理**：使用行上的文件夹按钮或阅读器中的 **分类** 来置顶对话并指定分类路径。列表固定按「置顶 → 分类树 → 未分类」分组。
- **结论卡片**：展示底线、要点、下一步与问答链路；点击「依据：消息 #N」跳转到来源。
- **导出**：导出当前或全部对话，格式为 Markdown 或 JSON（可选包含结论卡片）。
- **让 DSH 读取对话**：例如「找出我讨论备份方案的 DeepSeek 对话并总结结论」。DSH 会调用 `deepseek_viewer_*` 工具，并基于读取到的内容回答。

## 数据与安全

- **只读**：仅调用 `GET /api/v0/chat_session/fetch_page` 与 `GET /api/v0/chat/history_messages`，不调用发送、删除或重命名端点。
- **令牌**：存储于 DSH 凭据服务（默认引用 `DEEPSEEK_WEB_TOKEN`）或同名环境变量；只发送到 `baseUrl`（默认 `https://chat.deepseek.com`）。任何工具都不能读取或设置令牌。
- **对话内容**：仅缓存在 Host 内存中（默认 60 秒 TTL、40 条 LRU），不写入插件文件；导出文件由浏览器保存到用户选择的位置。
- **本地文件**：`$DSH_HOME/cache/deepseek-viewer/preferences.json`（阅读偏好）与 `$DSH_HOME/data/deepseek-viewer/library.json`（分类、置顶标记与标题/时间快照，不含消息正文与令牌）。
- **路由**：`/__deepseek-viewer/*` 仅接受 loopback 主机与同源请求，请求体上限 64 KiB。
- **内容限制**：仅解析文本与思考内容，不解析图片、附件与联网搜索结果正文；Web 端点目前最多暴露最近 100 条对话。结论卡片是确定性抽取，不是语义推理。
- **非官方接口**：`chat.deepseek.com` 的 Web API 可能随 DeepSeek 更新而变化；使用网页登录令牌配合本地工具的风险由用户自行判断。本项目为独立社区插件，与 DeepSeek 官方无隶属或背书关系。

## 兼容性

| 项目 | 说明 |
| --- | --- |
| DSH | `^0.3.0-rc.1 \|\| ^0.4.0-rc.1 \|\| ^0.4.1-alpha.1` |
| 运行时基线 | DSH `0.3.0-rc.4` 与 `0.4.0-rc.1` |
| 运行要求 | 纯 ESM；无第三方运行时依赖、无构建步骤、无原生模块 |

## 开发与测试

```powershell
npm test    # node --test --test-concurrency=1 test/*.test.mjs
```

## 文档

- [English README](./README.md)
- [架构说明](./docs/ARCHITECTURE.md)
- [更新日志](./CHANGELOG.md)

## 许可证

[MIT](./LICENSE)。DeepSeek、DeepSeek Harness 及相关标识归其各自所有者所有。
