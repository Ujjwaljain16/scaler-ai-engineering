# Week 3 — Conversation memory milestones

The same API has four explicitly selectable implementations so every required intermediate stage remains evaluable.

| Milestone | MEMORY_MODE | Source | Behavior |
|---|---|---|---|
| 01a | stateless | [memory service](01-memory-enabled-tutor/memory.js) | System + current prompt only |
| 01b | array | same service | Deliberately shared global Array; synthetic demonstration only |
| 01c | map | same service | Map keyed by conversation ID; RAM only |
| 02 | map | [React UI](02-multi-chat-frontend/main.jsx) | Stable UUIDs, New Chat, switching, local transcripts |
| 03 | mongo | [MongoDB storage](03-persistent-conversation-memory/) | Persistent metadata and messages, history APIs, UI reopening |

## Screenshots

Real Gemini responses, synthetic data. Click to enlarge.

| Memory-enabled tutor | Separate conversations | Saved history reopened after refresh |
|---|---|---|
| [![Memory tutor](../docs/evidence/screenshots/week3-memory-tutor.png)](../docs/evidence/screenshots/week3-memory-tutor.png) | [![Multiple chats](../docs/evidence/screenshots/week3-multi-chat.png)](../docs/evidence/screenshots/week3-multi-chat.png) | [![Persistent history](../docs/evidence/screenshots/week3-persistent-history.png)](../docs/evidence/screenshots/week3-persistent-history.png) |

[Captured browser requests and responses](../docs/evidence/screenshots/requests.json). Regenerate with `npm run screenshots`.

| Database documents | Validation and provider errors | Backend restart and retained memory |
|---|---|---|
| [![Conversation and Message records](../docs/evidence/screenshots/mongodb-documents.png)](../docs/evidence/screenshots/mongodb-documents.png) | [![HTTP 400 and 502](../docs/evidence/screenshots/http-error-responses.png)](../docs/evidence/screenshots/http-error-responses.png) | [![Backend restart proof](../docs/evidence/screenshots/backend-restart-recall.png)](../docs/evidence/screenshots/backend-restart-recall.png) |

These are rendered reports of actual database queries and API exchanges, not Compass/terminal screenshots. [Raw proof and process IDs](../docs/evidence/screenshots/extra-proof.json). Regenerate with `npm run screenshots:proof`.

## Run from the repository root

```powershell
npm ci
Copy-Item .env.example .env  # only if it does not exist
# Fill GEMINI_API_KEY and GEMINI_MODEL; set MEMORY_MODE=map
npm run week3:api           # http://127.0.0.1:3300
npm run week3:ui            # separate terminal: http://127.0.0.1:5173
```

For persistent mode, start `npm run db:local` in another terminal or use your own MongoDB. Set `MEMORY_MODE=mongo` and `MONGODB_URI` in root `.env`, then restart the API. It needs no seed. `db:local` retains its data in `.cache/dev-mongo`; ephemeral test servers are separate. To demonstrate Array/stateless stages, change mode and restart. The UI reports the current server mode; shared Array mode displays a warning.

Requires Node 22.12+. Shared package manifests, `.env.example` and ignore rules live at root. Never put keys in client code. Both Vite and API bind localhost.

## API contracts

- `POST /api/tutor/chat` (alias `/api/ai/chat`): `{ "conversationId": "chat-A", "prompt": "Explain closures" }` → 200 `{ "conversationId": "chat-A", "response": "..." }`.
- `DELETE /api/tutor/conversations/:id`: clears only that ID → 204. Array demonstration mode clears its deliberately shared Array.
- `GET /api/mode`: `{ "mode": "map" }`.
- Mongo mode only: `GET /api/conversations` → `[{id,title,updatedAt}]`, latest activity first.
- Mongo mode only: `GET /api/conversations/:id/messages` → `{conversationId,messages:[{role,content}]}`; unknown ID → 404.

IDs must match `[A-Za-z0-9_-]{1,100}`; prompt must be nonblank and at most 10,000 characters. Error JSON: `{error}`. Invalid input → 400, failed/empty provider answer → 502, database failure → 500. Retrieval does not invoke Gemini.

## How memory works

Each turn reads only the selected history, then sends `system, previous user/assistant pairs, current user` to LangChain. The current prompt appears once. Both messages are stored only after a nonempty successful model reply. A same-process queue serializes turns and clear operations for each ID; the Array demonstration uses one shared queue. Different IDs can run independently.

MongoDB uses separate Conversation and Message models. Metadata `_id` and Message.conversationId are strings. The first prompt supplies an insert-only title truncated to 100 characters. An upsert retains that title and updates activity. History uses a matching query sorted by `createdAt, _id` and lean role/content projections, never raw Mongoose documents in model input. The compound index is `(conversationId, createdAt, _id)`. Both GET endpoints are ordinary database queries.

The UI creates UUIDs in a lazy state initializer/New Chat handler. Local records hold each transcript. Sending/switching is disabled during pending operations; replies are assigned to the captured originating ID. Failures preserve the typed question and show an error without adding a fake assistant answer. Map-mode refresh loses the browser list; Mongo mode lists and reopens database chats after refresh.

## Limits

IDs partition data; they are not authentication or ownership checks. Use synthetic data locally. Stateless mode stores nothing. Array/Map state dies with the process; browser state is independent from server RAM. History grows without bounds; no windowing, summaries, RAG or memory library is used. Queues do not coordinate multiple server processes. MongoDB metadata upsert and ordered message insertion are separate writes, not a transaction: midway failure can leave metadata or partial messages. Clear is also multiple writes. A 500 never claims a successful turn, but does not imply rollback. Production consistency and authorization are out of scope.

## Verification

From root: `npm test`, `npm run test:browser`, `npm run build`, and `npm run acceptance` for real Gemini evidence. Tests include synthetic model-input traces for stateless/Array/Map, isolation, failures, same-ID concurrency and real MongoDB writes. Live acceptance starts the actual production backend in child processes, terminates and restarts it to demonstrate Map loss and Mongo history persistence, then stops the isolated MongoDB instance to verify real database-unavailable errors. Browser tests verify stable UUIDs, loading guards, switching, clear, refresh and persistent history reopening. Every browser scenario saves sanitized request/response JSON in `docs/evidence/browser/`. Browser tests require Chrome. See [evidence](../docs/evidence/README.md) and [HTTP examples](requests.http).

All Week 3 bonuses are included: dependency-free Node tests (`node --test test/memory-service.test.js`), selected-chat clear in UI and server, and Mongo history reopening after refresh.
