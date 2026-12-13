# 02 — Multi-conversation React UI

Use `MEMORY_MODE=map`. [Week 3 setup](../README.md). `main.jsx` implements stable UUIDs, per-chat transcripts, New Chat, switching, loading guards, errors and clear.

Browser scenarios in `test/browser/workspaces.spec.js` cover repeated UUIDs, new UUID/blank transcript, switched transcript restoration, blocked switching while loading, provider 502, empty input and refresh reset. See the [browser evidence](../../docs/evidence/README.md).
