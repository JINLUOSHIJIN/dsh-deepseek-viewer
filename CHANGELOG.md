# Changelog

## 1.2.0 — 2027-01-01

- Compatibility declaration expanded: `engines.dsh` is now `^0.3.0-rc.1 || ^0.4.0-rc.1 || ^0.4.1-alpha.1`, covering DSH 0.3.0-rc.1 through stable 0.3.x, 0.4.0-rc.1 through 0.4.1-alpha.1, and later stable 0.4.x. No runtime behavior code changed in this release.
- Existing unit tests pass; previous runtime verification records for the older tested versions remain below and are not rewritten.


## 1.1.0 — 2026-12-31

- Added **anonymous mode** (`allowAnonymous`, default `true`): without a token the workbench can start and try the public web endpoints; requests omit the `Authorization` header. When the upstream requires login, the workbench keeps the anonymous state and shows the connect-token path. Set `allowAnonymous: false` to require a token again.
- Improved the web-login guidance and connection status text (anonymous mode label, login-ready hint).
- Fixed the in-flight cache cleanup race after a cache clear.
- **Fixed the DSH client-module sync failure** (`client-modules: could not load "dsh-deepseek-viewer": ... loaded without registering "dsh-deepseek-viewer" via __ModuleLoader__.load`): a missing parenthesis in the onboarding view left `client.js` syntactically invalid, so the bundle never registered. Added `test/client-bundle.test.mjs`, which parses `client.js` and asserts the `__ModuleLoader__.load({ id: 'dsh-deepseek-viewer', factory })` contract plus the injected services, so this cannot regress silently.
- Tests now run with `node --test --test-concurrency=1 test/*.test.mjs` (25 tests).
- Multi-version support is unchanged: `engines.dsh` remains `^0.3.0-rc.4 || ^0.4.0-rc.1`.

## 1.0.1 — 2026-12-31

- Added DSH 0.4.0-rc.1 support: `engines.dsh` is now `^0.3.0-rc.4 || ^0.4.0-rc.1` (DSH 0.3.0-rc.4 and 0.4.0-rc.1 are both supported).
- Verified the runtime against an isolated DSH 0.4.0-rc.1 installation with the local mock API: the bundle loads, four tools/system-prompt context register, `/status`, `/list` and `/library` routes work, and the sidebar workbench renders the full pinned/category workbench, reader and conclusion card.
- No runtime code changes were required; this release is the compatibility metadata update plus the format-1 Discover index and corrected installation documentation.

## 1.0.0 — 2026-12-31

First public release.

- Read-only sidebar workbench for `chat.deepseek.com`: directory, title filter, full-text search, three-pane reader with Markdown-safe rendering and thinking disclosure, cited conclusion card, single/all conversation Markdown + JSON export.
- Four read-only agent tools (`deepseek_viewer_list`, `deepseek_viewer_search`, `deepseek_viewer_read`, `deepseek_viewer_brief`) and a system-prompt capability note so DSH reads the user's DeepSeek chats directly when asked.
- Pinned-first list with persistent upstream pin snapshots and local pin overrides; saved pins survive upstream unpinning and chats leaving the latest 100.
- Hierarchical custom categories (up to 4 levels): inline create/assign, add child, rename with subtree/assignment migration, delete back to Unfiled; collapsible Pinned → category tree → Unfiled grouping.
- Token handling through the DSH credential store only; no token echo in status, tools, errors, logs, prompts or local data files; token redaction in errors; system prompt forbids asking for tokens in chat.
- Documentation, sanitized synthetic screenshots, raster market icons, DSHM custom catalog, automated tests and public-release metadata.
