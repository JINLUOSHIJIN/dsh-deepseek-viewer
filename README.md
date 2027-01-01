# DeepSeek Chat Viewer (`dsh-deepseek-viewer`)

> **1.2.0 (2027-01-01) compatibility update**: `engines.dsh` is now `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`. This covers DSH 0.3.0-rc.1 through the stable 0.3.x line, 0.4.0-rc.1 through 0.4.1-alpha.1, and later stable 0.4.x releases. The 1.1.0 baseline passed its runtime checks on DSH 0.3.0-rc.4 and 0.4.0-rc.1. The wider range is a compatibility declaration extension; the existing test suite still passes, but every release in the range is not individually claimed as runtime-tested.

A read-only workbench and four read-only agent tools for your [chat.deepseek.com](https://chat.deepseek.com) conversations inside **DeepSeek Harness (DSH)**. Search and read chats with their thinking, build cited conclusion cards, export Markdown / JSON, pin important chats, and organize them in a category tree.

![DeepSeek Chat workbench](docs/screenshots/workbench.webp)

> Screenshots use synthetic mock data from this repository and are cropped to the plugin panel only — host sidebars, browser chrome, account information and third-party desktop overlays are excluded. No real account content is shown.

## Features

- **Read-only workbench** in the sidebar (`DeepSeek 对话`): directory, title filter, full-text search, three-pane reader, thinking disclosure, conclusion card, copy, single/all conversation Markdown + JSON export.
- **Anonymous mode (on by default)**: without a token the workbench can still start and try the public web endpoints (no `Authorization` header). If the upstream requires login, the anonymous state is kept and the UI points to the token-connect flow. Set `allowAnonymous: false` to require a token.
- **Proactive agent reading**: a short read-only capability note is injected into DSH's system context. When you mention your DeepSeek web chats or conclusions, DSH calls `deepseek_viewer_search/list/read/brief` directly and uses what it reads — no link or pasted transcript required. It points you to the sidebar if not connected and never asks for a token in chat.
- **Cited conclusion card**: bottom line, key points, next steps, Q&A trail, each linked to a source message index. Deterministic local extraction — no extra model call and no content upload.
- **Pinned-first and persistent**: upstream `pinned` chats are captured and always listed first (`DeepSeek` tag); you can pin any chat locally (`Mine`). Saved pins survive upstream unpinning and chats dropping out of the latest 100.
- **Hierarchical categories**: up to four levels (e.g. `Work/DSH/Plugins`), created inline while classifying or managed from **Manage categories** (add children, rename with subtree/assignment migration, delete back to Unfiled). The list groups Pinned → category tree → Unfiled, collapsible; pinned rows keep their category chip.
- **Four read-only agent tools**: `deepseek_viewer_list`, `deepseek_viewer_search`, `deepseek_viewer_read`, `deepseek_viewer_brief` — readable by id, title or URL, with pagination and bounded output.

| Pinned + categories | Classify & pin |
| --- | --- |
| ![Pinned and categories](docs/screenshots/pinned-categories.webp) | ![Classify dialog](docs/screenshots/classify-dialog.webp) |

| Full-text search | Manage categories |
| --- | --- |
| ![Search](docs/screenshots/search.webp) | ![Category manager](docs/screenshots/category-manager.webp) |

## Install

Requires DSH within `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1` (from 0.3.0-rc.1 through stable 0.3.x, 0.4.0-rc.1 through 0.4.1-alpha.1 and later stable 0.4.x; baseline runtime-verified on 0.3.0-rc.4 and 0.4.0-rc.1). Pure ESM, no third-party runtime dependencies, no build step and no native module.

### In the DSHM tablet app's plugin market

DSHM's **Plugins** page has three tabs: **My plugins**, **Plugin market**, and **Discover**.

- **Plugin market** is the bundled **dshmarket** — the tablet's install channel (it uses DSHM's in-process install queue). **Use this one.**
- **Discover** is DSH's official Discover page. Its **Index sources** dialog only accepts a **format-1 plugin market index (`format: 1`)**, which is not the same document as dshmarket's plugin catalog. Putting `dshmarket-catalog.json` under **Discover → Index sources** gives `$: format must be 1`; that is the wrong place/file.

**Option A (recommended) — add a custom catalog inside dshmarket**

> Custom catalogs require dshmarket ≥ 1.78.0 (DSHM 1.2.2 is recent and normally satisfies this; if there is no "Plugin catalogs" setting, update dshmarket in the market first).

1. Open DSHM → **Plugins** → tap the **Plugin market** tab (the dshmarket page — **not** the **Discover** tab).
2. Inside the market open **Settings → Advanced → Plugin catalogs → Add catalog**.
3. Enter this repository's **dshmarket catalog** URL (Raw first, jsDelivr as fallback):

   ```text
   https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/dshmarket-catalog.json
   https://gcore.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/dshmarket-catalog.json
   https://cdn.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/dshmarket-catalog.json
   ```

   > **Cache note**: `raw.githubusercontent.com` is authoritative and current; jsDelivr / Gcore `@main` URLs are CDN-cached and may briefly serve an older version after a release (e.g. still 1.0.0 with the old engine range). For this version use Raw, or the version-pinned `@v1.1.0` mirrors above (verified to return 1.0.1).

4. Save, then use the market's own search/discover area (not the top **Discover** tab), search for **DeepSeek 对话** (or `dsh-deepseek-viewer`), install, and restart DSHM when prompted. The source label is "DeepSeek 对话".

**Option B — if you want to use the top Discover → Index sources dialog**

Remove the two `dshmarket-catalog.json` entries from **Index sources**, then add this repository's **DSH format-1 index**:

```text
https://raw.githubusercontent.com/JINLUOSHIJIN/dsh-deepseek-viewer/main/index.json
https://gcore.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/index.json
https://cdn.jsdelivr.net/gh/JINLUOSHIJIN/dsh-deepseek-viewer@v1.1.0/index.json
```

> Again prefer Raw; `@main` mirrors may lag briefly after a release, while `@v1.1.0` was verified to return 1.1.0 (`engines.dsh: ^0.3.0-rc.4 || ^0.4.0-rc.1`).

`index.json` passes DSH `0.3.0-rc.4` and `0.4.0-rc.1`'s `parseMarketIndex` (`format: 1`, `dsh-deepseek-viewer@1.1.0`, pinned git commit). After saving, Discover should show the **DeepSeek 对话** card. Note: Discover installs through DSH's own plugin manager; if the install step fails on the DSHM tablet, use Option A — DSHM's supported install route is dshmarket's in-process install queue.

**Option C — public catalog (after listing)**

This repository is submitted to [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) ([PR #28492](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/28492)), which feeds DSHM's public catalog. Once listed, search **DeepSeek 对话** directly with no custom catalog needed. That catalog requires repositories to be at least 24 hours old, so a fresh repository's listing PR clears the age gate automatically after that; use Option A until it is merged.

**Option D — paste a GitHub spec** in DSHM's plugin install entry:

```text
github:JINLUOSHIJIN/dsh-deepseek-viewer
```

**Option E — manual tarball** from [Releases](https://github.com/JINLUOSHIJIN/dsh-deepseek-viewer/releases):

```bash
dsh plugin --profile web add ./dsh-deepseek-viewer-1.1.0.tgz
```

### Desktop DSH / other DSH hosts

```bash
dsh plugin --profile web add github:JINLUOSHIJIN/dsh-deepseek-viewer
```

or, from a local checkout of this repository:

```bash
dsh plugin --profile web add ./dsh-deepseek-viewer
```

Then open **DeepSeek 对话** in the DSH sidebar. **Compatibility note**: version 1.2.0 declares DSH `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1` — 0.3.0-rc.1 through stable 0.3.x, 0.4.0-rc.1 through 0.4.1-alpha.1 and later stable 0.4.x. The underlying 1.1.0 behavior was runtime-verified on DSH 0.3.0-rc.4 and 0.4.0-rc.1; the wider range extends that declaration and keeps the existing tests green, without claiming an individual runtime run on every release.

## Connect

1. Sign in to `chat.deepseek.com` in a browser.
2. In DevTools → Console run the snippet (or copy `userToken` from Application → Local Storage → `chat.deepseek.com`):

   ```js
   copy(JSON.parse(localStorage.userToken).value)
   ```

3. Open **DeepSeek 对话** in DSH, paste the value into **DeepSeek 网页 userToken** and click **连接并验证**. The token is validated before it is saved.

> **Token safety**: a `userToken` is equivalent to your DeepSeek web login. Paste it only into the plugin's password field — never into chat, screenshots, issues or any public place. If it is exposed, sign out and back in at `chat.deepseek.com` to rotate it, then enter the new token in the plugin settings. The plugin never echoes the token in tool results, page status, logs, prompts, exports or config; no tool can read or set it; and the system note tells agents never to ask you to paste it in chat.

## Usage

- **Find**: title filtering as you type; press Enter to search message text across recent chats; jump to and highlight the matching message.
- **Read**: safe Markdown for headings, lists, tables, quotes, code blocks and inline code; optional thinking view; links limited to `http(s):` and `mailto:`.
- **Pins & categories**: use the folder button on a row or **分类** in the reader toolbar to toggle a pin, choose a category or enter a new path (`Work/DSH` is created and assigned on save). The folder button in the list header opens **Manage categories** (new root/child, rename with migration, delete back to Unfiled). Groups are always Pinned → category tree → Unfiled; collapse a group from its header.
- **Conclusion card**: bottom line, key points, next steps and Q&A trail; click **依据：消息 #N** to jump to the source. Configure point/turn counts and extraction in settings.
- **Export**: current or all chats, Markdown or JSON (optional cards). All-chat export shows progress and skips failed chats with a notice.
- **Settings**: thinking default, density, points, Q&A turns, action items, token update, disconnect, cache clearing.

### Let DSH read your DeepSeek chats

Once connected, just ask, for example:

- "Find the DeepSeek chat where I discussed backup options and summarize the conclusion."
- "Use my DeepSeek discussion about this project to answer."
- "List the next steps from my latest DeepSeek chat."

DSH calls `deepseek_viewer_list/search` and then `read/brief` as needed and uses the content in its answer. If it does not trigger on a vague request, name the tool: "call deepseek_viewer_search with `backup`". The tools are read-only: nothing is sent, deleted or modified on the DeepSeek website.

The tools are registered on DSH's global tool registry and can be called by other agents that have access to global tools (for example Aurabot owner sessions); group-guest visibility depends on that agent's own allowlist. Other plugins can use the read-only `ctx.get('deepseekViewer')` face (`status`, `listConversations`, `searchConversations`, `readConversation`, `briefConversation`, `libraryState`).

## Data & security

- **Read-only**: only `GET /api/v0/chat_session/fetch_page` and `GET /api/v0/chat/history_messages`; no send/delete/rename endpoints are called.
- **Token**: stored in the DSH credential store (default ref `DEEPSEEK_WEB_TOKEN`, configurable via `credentialRef`) or supplied by an environment variable of the same name; sent only to `baseUrl` (default `https://chat.deepseek.com`). Only the browser password field can submit it; there is no set-token tool; status exposes only `configured / writable / source` metadata; errors are redacted against the real token and `Bearer …` patterns.
- **Conversation content**: cached in Host memory only (default 60 s TTL, 40-chat LRU); never written to plugin files. Exports are saved by the browser where you choose.
- **Local files**:
  - `$DSH_HOME/cache/deepseek-viewer/preferences.json` — reading/extraction preferences.
  - `$DSH_HOME/data/deepseek-viewer/library.json` — category paths, assignments, pin flags and a title/time/upstream-flag snapshot of pinned chats. **No message bodies and no token.** Deleting it resets categories/pins without touching your DeepSeek account; upstream pins are re-synced on the next directory read.
- **Routes**: `/__deepseek-viewer/*` accepts loopback hosts and same-origin requests only (`dsh-app:` or the same loopback authority); cross-origin requests get 403; request bodies are capped at 64 KiB.
- **Privacy boundary**: pinned snapshots store chat titles under the local data directory; consider whether that is appropriate for your titles. Nothing is uploaded to a third party.
- **Unofficial API**: the `chat.deepseek.com` web API may change when DeepSeek updates its site; using a web login token with a local tool is at your own discretion and subject to DeepSeek's terms. This is an independent community plugin, not affiliated with or endorsed by DeepSeek.
- **Content limits**: text and thinking only; images, attachments and web-search result bodies are not parsed; `INCOMPLETE` replies are marked with available text kept. The web endpoint currently exposes at most the latest 100 chats (signalled by `has_more`); older chats cannot be paged through it.
- **Conclusion card** is deterministic and extractive, good for quick orientation and citations, not semantic reasoning; use `read` with an agent for deeper analysis.

## Configuration

`cordis.patch.yml` accepts: `credentialRef`, `baseUrl`, `allowAnonymous` (default `true`: try public endpoints without a token), `pageSize` (2–100, default 100), `maxConversations` (default 100), `requestTimeoutMs`, `cacheTtlMs`, `maxCacheEntries`, `maxResponseBytes`, `maxHistoryChars`, `maxToolChars`, `briefMaxTurns`.

Anonymous mode omits the `Authorization` header. If the DeepSeek web endpoint allows public reads, the workbench can show them; if it requires login, the workbench keeps the anonymous state and points to the token connection. Login always happens on `chat.deepseek.com`; the plugin never sees a password.

`pageSize` cannot be 1: the live endpoint rejects `count=1` with HTTP 200 `biz_code=1 / "illegal count"`. Validation uses `count=20`; use 20 or higher for directory reads.

## Tests & verification

Verified on DSH `0.3.0-rc.4` and `0.4.0-rc.1` (Windows / Web profile, Node 24):

- **25 Host tests pass**: `node --test --test-concurrency=1 test/*.test.mjs` — token parsing, normalization, HTTP/business error redaction, conclusion extraction, directory/read/search/preferences, routes/tools, category CRUD and migration, pin persistence/override, corrupt-file fallback and anonymous-mode status/header behavior. `client-bundle.test.mjs` parses `client.js` and asserts the `__ModuleLoader__.load({ id: 'dsh-deepseek-viewer', factory })` registration + client injection contract, so a missing registration cannot silently break the DSH plugin page again.
- Full local-mock UI walkthrough with synthetic data: connect, reader, Markdown tables/code, thinking, conclusion card and citation jumps, full-text search, settings, export, pinned group, create/assign/nest/rename/delete categories, local pin and category chips. The public screenshots come from this synthetic set.
- **DSH 0.4.0-rc.1 compatibility test (done for 1.0.1)**: installed 0.4.0-rc.1 in an isolated DSH_HOME with the mock API. The old `^0.3.0-rc.4` engine was skipped by the host as incompatible; after widening to `^0.3.0-rc.4 || ^0.4.0-rc.1` the bundle loaded. Host: `/status` (env credential source), `/list` (4 mock chats, pinned first), `/library` (2 saved upstream pin snapshots) all worked. UI: the sidebar entry and full three-pane workbench (pinned/other groups, reader, conclusion card) rendered. **No runtime code changes were needed.** The 1.1.0 anonymous-mode/client-fix delta was not re-run on a full 0.4 host; the engine range is unchanged and both versions share the same `__ModuleLoader__` registration contract.
- **1.1.0 fix**: completed the missing parenthesis in the onboarding copy so `client.js` is valid again and registers with `__ModuleLoader__`; added the client-bundle contract test. The multi-version range is unchanged (DSH 0.3.0-rc.4 / 0.4.0-rc.1).
- Real `chat.deepseek.com` reads, business-error mapping and upstream pin sync were exercised during development; this public repository contains no real account data, tokens, chat titles or verification logs.
- **Not verified / limits**: installation and interaction on a physical HarmonyOS / DSHM tablet; other DSH versions beyond the tested 0.3.0-rc.4 and 0.4.0-rc.1 (e.g. 0.4.0-rc.2 / 0.4.1) were not tested individually; Aurabot end-to-end through QQ; a verbatim real-account full export check.

## License

MIT — see [LICENSE](LICENSE). DeepSeek, DeepSeek Harness and related marks belong to their respective owners; this is an independent community project with no official endorsement.

- Issues: [GitHub Issues](https://github.com/JINLUOSHIJIN/dsh-deepseek-viewer/issues)
- Changelog: [CHANGELOG.md](CHANGELOG.md)
- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
