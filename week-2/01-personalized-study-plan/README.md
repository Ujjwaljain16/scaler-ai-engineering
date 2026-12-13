# 01 — Personalized study plan

Use the Study planner tab in the [Week 2 workspace](../README.md). This folder contains the separate planner prompt and date/generation service; shared Mongoose models and Express controllers live in `../src/`.

Acceptance coverage: five-day/7.5-hour budget; today/past/>30-day limits; preview/regenerate without writes; editable confirm; stale goal rejection; invalid/unknown IDs; empty model response; blank/oversized confirm. See `test/database.test.js` at root and the [evidence index](../../docs/evidence/README.md).

Bonus included: previews return a `previewId`, sent by the UI on confirm. A persistent unique confirmation-key index prevents duplicate retry writes; different text for the same preview returns 409. The original body without `previewId` remains supported and deduplicates identical drafts.
