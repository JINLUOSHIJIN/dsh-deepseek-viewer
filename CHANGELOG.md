# Changelog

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
- Documentation, sanitized synthetic screenshots, raster market icons, DSHM custom catalog, automated tests (24) and public-release metadata.
