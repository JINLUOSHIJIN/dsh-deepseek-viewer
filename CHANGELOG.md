# Changelog

## 1.0.0 — 2026-12-31

First public release.

- Read-only sidebar workbench for `chat.deepseek.com`: directory, title filter, full-text search, three-pane reader with Markdown-safe rendering and thinking disclosure, cited conclusion card, single/all conversation Markdown + JSON export.
- Four read-only agent tools (`deepseek_viewer_list`, `deepseek_viewer_search`, `deepseek_viewer_read`, `deepseek_viewer_brief`) and a system-prompt capability note so DSH reads the user's DeepSeek chats directly when asked.
- Pinned-first list with persistent upstream pin snapshots and local pin overrides; saved pins survive upstream unpinning and chats leaving the latest 100.
- Hierarchical custom categories (up to 4 levels): inline create/assign, add child, rename with subtree/assignment migration, delete back to Unfiled; collapsible Pinned → category tree → Unfiled grouping.
- Token handling through the DSH credential store only; no token echo in status, tools, errors, logs, prompts or local data files; token redaction in errors; system prompt forbids asking for tokens in chat.
- Documentation, sanitized synthetic screenshots, raster market icons, DSHM custom catalog, automated tests (24) and public-release metadata.
