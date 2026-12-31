# Architecture

```text
chat.deepseek.com (read-only web API)
        │  GET fetch_page / history_messages   (Bearer userToken, only to configured baseUrl)
        ▼
lib/deepseek-client.js  ── envelope / error / timeout / size limit / no secret echo
        ▼
lib/normalize.js        ── fragments REQUEST/RESPONSE/THINK → messages; active branch; timestamps
        ▼
lib/viewer-service.js   ── memory cache, directory, resolve by id/title, paginated read, full-text search
        │                   lib/brief.js (extractive card) · lib/format.js (Markdown, pinned markers)
        ├── lib/library.js ── category tree, assignments, pin overrides + pinned title/time snapshots
        │                     (merged into every directory; stored at $DSH_HOME/data/deepseek-viewer/library.json)
        ├── lib/tools.js ── 4 read-only model tools (list / search / read / brief)
        ├── lib/routes.js ── loopback, same-origin JSON routes for client.js (incl. GET/POST /library)
        ├── lib/preferences.js ── reading/extraction preferences ($DSH_HOME/cache/deepseek-viewer/preferences.json)
        └── plugin.js ───── ctx.inject(['systemPrompt']) → short read-only capability note for agents
                                  ▲
client.js (DSH Web slot: sidebar.panellist + main) ── pinned-first/category tree list, classify dialog,
            category manager, reader, search, card, settings, export
```

- The Web UI and tools call the same `ViewerService` methods. Token mutation exists only on the UI route path and is never exposed as a tool or in the read-only `deepseekViewer` service face.
- Conversation content is held in a bounded in-memory cache; no message content is written to disk. Preferences live under `$DSH_HOME/cache/deepseek-viewer/`. User-owned classification/pin state lives under `$DSH_HOME/data/deepseek-viewer/library.json`: `{ version, categories, assignments, pins, pinnedSessions }`. `pinnedSessions` stores only a sanitized title, update time and upstream-pin flag for pinned chats so they remain listable after leaving the latest 100; it never stores messages or a token.
- **Pinned merge algorithm** (`LibraryStore.applyUpstreamSessions`): for each upstream directory row, `upstreamPinned===true` becomes `pins[id]=true` unless the user explicitly set `false`; snapshots refresh while pinned. Every `pins[id]===true` entry not present upstream is re-inserted from its snapshot (`fromSavedPin:true`). The merged list is sorted pinned-first, then `updatedAt` descending. Local unpin writes an explicit `false` that overrides future upstream pins. `setPin` invalidates the directory cache so tools see the new order/merged saved pins on their next list call.
- **Category model**: one category path per conversation (or none); paths are `/`-separated, at most 4 segments / 40 chars per segment / 120 chars total, with reserved top-level names refused. Creating/assigning a nested path auto-creates parents; rename migrates the whole subtree and assignments and prunes empty ancestors; delete removes the subtree and its assignments (chats return to Unfiled). Assignments for chats outside the latest 100 remain persisted for when they return.
- **List grouping**: pinned group first (even if pinned rows also have a category; a chip shows it), then preorder category groups that contain sessions (parent headers use subtree counts; depth indentation), then Unfiled (or "Other conversations" when only pins exist). Purely flat mode is used when there are no pins and no categories. All grouping is derived client-side from `/library` + the directory; the backend only owns ordering and persistence.
- **Agent discoverability**: `plugin.js` registers a static `systemPrompt.context` (`name:'deepseek-viewer'`, order 230, no interpolation) describing when to call the four read-only tools, to use their results directly, and not to ask for links/full text/tokens. Optional injection keeps the plugin loadable in profiles without `systemPrompt`.
- The Web client is a plain `window.__ModuleLoader__` factory, uses React only through the browser module table, imports no Harness Client package, and renders Markdown itself without `dangerouslySetInnerHTML`.
- Extraction is deterministic and extractive. It never calls an LLM; the source message index is attached to the conclusion and each turn. This keeps the plugin useful without extra model cost or data egress and makes the result auditable.
- Upstream limits: only the most recent at most 100 conversations are returned; no usable cursor exists as of 2026-12-23. The client follows a cursor only when the server actually supplies one.
- The running installation's `host-webserver` compression middleware is why route responses omit `Content-Length`; `client.js` shares one regex instance per Markdown inline parse and never recursively reuses mutable `lastIndex`.
- `/library` is one `kind:'exact'` route handling GET and POST (`assign`, `pin`, `createCategory`, `renameCategory`, `deleteCategory`); this avoids the carrier's duplicate-path route rollback. When an upstream pin flag is dropped from the page, local state wins; when a saved pinned chat is outside the page, `read` resolves it by saved id/title and fetches its history as usual.
- No native modules, child processes, external packages, filesystem writes outside `$DSH_HOME`, or network destinations besides the configured `baseUrl` are used by the plugin. The Host uses only Node built-ins (`node:https`, `node:fs/promises`, `node:crypto`, `node:path`, `node:os`); the browser client is a self-contained module. This is intended to keep it runnable on sandboxed DSH hosts such as DSHM, though HarmonyOS was not physically tested.
