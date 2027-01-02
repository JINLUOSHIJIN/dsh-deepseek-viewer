# dsh-deepseek-viewer

A read-only workbench and four read-only agent tools for your [chat.deepseek.com](https://chat.deepseek.com) conversations inside **DeepSeek Harness (DSH)**. Browse, search and read chats with their thinking, build cited conclusion cards, export Markdown / JSON, pin important chats and organize them in a category tree.

[中文文档](./README.zh.md)

![DeepSeek Chat workbench](docs/screenshots/workbench.webp)

> Screenshots use synthetic mock data from this repository; no real account content is shown.

## Features

- **Read-only workbench** in the sidebar (**DeepSeek 对话**): directory, title filter, full-text search, three-pane reader, thinking disclosure, conclusion card, copy, and single/all chat export to Markdown or JSON.
- **Anonymous mode** (on by default): the workbench can start without a token using public web endpoints; if the upstream requires login, it keeps the anonymous state and points to the token flow. Set `allowAnonymous: false` to require a token.
- **Proactive agent reading**: a short read-only capability note is injected into DSH's system context. Mention your DeepSeek web chats and DSH can call `deepseek_viewer_search / list / read / brief` directly without a link or pasted transcript.
- **Cited conclusion card**: bottom line, key points, next steps and Q&A trail, each linked to its source message. Local, deterministic extraction — no extra model call and no content upload.
- **Pinned-first and persistent**: upstream pinned chats are always listed first; local pins survive upstream unpinning and chats dropping out of the latest 100.
- **Hierarchical categories**: up to four levels (for example `Work/DSH/Plugins`), created inline or managed from **Manage categories**, with rename/delete migration.
- **Four read-only agent tools**: `deepseek_viewer_list`, `deepseek_viewer_search`, `deepseek_viewer_read`, `deepseek_viewer_brief`.

| Pinned + categories | Classify & pin |
| --- | --- |
| ![Pinned and categories](docs/screenshots/pinned-categories.webp) | ![Classify dialog](docs/screenshots/classify-dialog.webp) |
| **Full-text search** | **Manage categories** |
| ![Search](docs/screenshots/search.webp) | ![Category manager](docs/screenshots/category-manager.webp) |

## Install

Requires DSH `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`. Pure ESM, no runtime dependencies, no build step and no native modules.

```sh
# From GitHub (desktop DSH / other DSH hosts)
dsh plugin --profile web add github:JINLUOSHIJIN/dsh-deepseek-viewer

# From a Release tarball
dsh plugin --profile web add https://github.com/JINLUOSHIJIN/dsh-deepseek-viewer/releases/download/v1.2.0/dsh-deepseek-viewer-1.2.0.tgz
```

**DSHM tablet (Plugin market / dshmarket)**

- Add the custom catalog in **Plugin market → Settings → Advanced → Plugin catalogs**:
  `https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/dshmarket-catalog.json`
- Or add the format-1 index source in **Discover → Index sources**:
  `https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/index.json`

After installing, open **DeepSeek 对话** in the DSH sidebar.

## Connect

1. Sign in to `chat.deepseek.com` in a browser.
2. In DevTools → Console run the snippet (or copy `userToken` from Application → Local Storage → `chat.deepseek.com`):

   ```js
   copy(JSON.parse(localStorage.userToken).value)
   ```

3. In **DeepSeek 对话**, paste the value into **DeepSeek 网页 userToken** and click **连接并验证**. The token is validated before it is saved.

> **Token safety**: a `userToken` is equivalent to your DeepSeek web login. Paste it only into the plugin's password field — never into chat, screenshots or issues. If exposed, sign out and back in at `chat.deepseek.com` to rotate it.

## Usage

- **Find & read**: filter by title as you type; press Enter to full-text search messages; open a chat in the reader, which renders headings, lists, tables, quotes, code blocks and optional thinking.
- **Organize**: use the folder button on a row or **分类** in the reader to pin a chat and assign a category path. Groups are always Pinned → category tree → Unfiled.
- **Conclusion card**: bottom line, key points, next steps and Q&A trail; click a citation to jump to the source message.
- **Export**: current or all chats, Markdown or JSON (optional cards).
- **Ask DSH**: for example, “Find the DeepSeek chat where I discussed backup options and summarize the conclusion.” The agent uses `deepseek_viewer_*` tools and answers with what it reads.

## Data & security

- **Read-only**: only `GET /api/v0/chat_session/fetch_page` and `GET /api/v0/chat/history_messages`; no send, delete or rename endpoints are called.
- **Token**: stored in the DSH credential store (default ref `DEEPSEEK_WEB_TOKEN`) or supplied by an environment variable of the same name; sent only to `baseUrl` (default `https://chat.deepseek.com`). No tool can read or set it.
- **Conversation content**: cached in host memory only (default 60 s TTL, 40-chat LRU); never written to plugin files. Exports are saved by the browser where you choose.
- **Local files**: `$DSH_HOME/cache/deepseek-viewer/preferences.json` (reading preferences) and `$DSH_HOME/data/deepseek-viewer/library.json` (categories, pin flags and title/time snapshots; no message bodies or token).
- **Routes**: `/__deepseek-viewer/*` accepts loopback hosts and same-origin requests only; request bodies are capped at 64 KiB.
- **Limits**: text and thinking only (no images, attachments or web-search result bodies); the web endpoint exposes at most the latest 100 chats. The conclusion card is extractive, not semantic reasoning.
- **Unofficial API**: `chat.deepseek.com` may change its web API at any time. This is an independent community plugin, not affiliated with or endorsed by DeepSeek.

## Compatibility

| Item | Details |
| --- | --- |
| DSH | `^0.3.0-rc.1 \|\| ^0.4.0-rc.1 \|\| ^0.4.1-alpha.1` |
| Runtime baseline | DSH `0.3.0-rc.4` and `0.4.0-rc.1` |
| Requirements | Pure ESM; no third-party runtime dependencies, build step or native module |

## Development

```powershell
npm test    # node --test --test-concurrency=1 test/*.test.mjs
```

## Documentation

- [中文文档](./README.zh.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Changelog](./CHANGELOG.md)

## License

MIT — see [LICENSE](./LICENSE). DeepSeek, DeepSeek Harness and related marks belong to their respective owners.
