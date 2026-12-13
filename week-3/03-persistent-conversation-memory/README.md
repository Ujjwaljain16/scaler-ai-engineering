# 03 — Persistent conversation memory

Use `MEMORY_MODE=mongo`. [Week 3 setup and API contracts](../README.md). This folder contains separate Conversation/Message schemas and the async storage adapter. The shared React UI also implements the optional history reopening bonus.

Tests cover first pair, second turn, retained title, isolated ID, latest-first list, chronological role/content projections, unknown retrieval, bad ID, provider failure and database error. Live acceptance terminates and restarts the actual production backend, then reuses the same conversation ID successfully. It exports raw synthetic database documents and stops the isolated MongoDB instance to verify real HTTP 500 responses. Browser tests reopen history after refresh. See the [evidence index](../../docs/evidence/README.md). Writes on standalone MongoDB are explicitly not atomic.
