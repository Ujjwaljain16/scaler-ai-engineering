# Final assignment and bonus audit

Audited against the retained official briefs on 13 December 2026. All mandatory implementation items and all six optional bonuses are implemented. The evidence gaps from the initial audit have been closed. Rubric marks remain an instructor judgment; passing checks do not promise 100/100 or guarantee every future model response.

## Week 2 requirements

| Assignment | Required items | Status and evidence |
|---|---|---|
| 01 Study planner | Shared LangChain adapter; separate prompt/service; saved MongoDB goal context; inclusive UTC days and 1–30-day limit; topics/proficiency/deadline/time context; day-wise practice/revision; preview/confirm UI; preview/regenerate without persistence; revalidate date/version on confirm; 400/404/409/502/500 handling | Implemented. Backend/date tests; live cases 1–18; browser planner test; actual saved plan in raw database records |
| 02 Interview workspace | React creation/practice/history; Mongoose references and reusable controllers/services; separate interviewer/evaluator prompts; role/topic/difficulty/count context; correctness/missing concepts/reasoning/improvement feedback; successful nonempty responses only; input/profile/provider/database errors; untrusted candidate fields treated as data | Implemented. Backend tests; live cases 19–32 include Beginner/Advanced five-question sets, correct/partial/incorrect/adversarial answers and coding evaluation; browser creation/history/selector tests |
| 03 Project reviewer | Separate rubric and untrusted evidence; criterion-by-criterion observations and missing evidence; no invented execution/repository/grades; distinct draft and final feedback; explicit approval; Mongoose references/services/prompts/React; required fields/text/IDs/state validation; repeat approval 409; failed generation creates no review | Implemented. Backend tests; live cases 33–45 include summary-only and adversarial comments; browser verifies explicit approval and both draft/approved restoration after refresh. Prompt was strengthened after the initial inaccurate API suggestion |

The Week 2 rubric categories are covered by actual MERN persistence and UI flows (30), live LangChain integration and separate prompts (25), saved-record grounding and reviewed generation (20), input/state/provider/database failure handling (15), and organized code, setup docs, tests and evidence (10). These are coverage mappings, not awarded scores.

## Week 3 requirements

| Assignment | Required items | Status and evidence |
|---|---|---|
| 01 Memory tutor | Stateless stage; shared Array demonstration; isolated Map service; separate system and chronological matching user/assistant history; current question once; successful pairs only; valid IDs/prompts; clear selected ID; 400/502; synthetic traces | Implemented. Node trace/service tests plus live cases 46–60. Production child processes demonstrate stateless loss, Array leakage, Map A/B isolation, clear A preserving B, and loss after a literal backend process restart |
| 02 Multi-chat UI | UUID in lazy initializer/New Chat; active ID and local records; new ID/empty transcript; switching restores correct history; selected ID on requests; originating-ID response routing; pending guards; loading/empty/failure handling; Map backend | Implemented. Five dedicated browser scenarios cover the full set, including network UUID assertions, loading, 502 without fabricated messages, clear and refresh reset. Captured exchanges live in `docs/evidence/browser/` |
| 03 Persistent history | Separate string-ID Conversation and ObjectID Message schemas; compound index; matching async lean role/content query; createdAt/_id ordering; metadata upsert and original title; successful pair saved after generation and awaited; 400/404/502/500; ordinary list/message GET routes; synthetic local data and ownership limitations | Implemented. Backend tests, live cases 61–71, raw database records and browser reopening. Production backend PID changes between turns, and history still informs the reply. Stopping actual test MongoDB produces controlled 500 for retrieval and chat |

The Week 3 rubric categories are covered by required UI/APIs and matching history (30), explicit application-managed memory and message assembly (25), observed isolation/restart behavior (20), negative/provider/database scenarios with synthetic data (15), and tests/docs/evidence (10).

## All optional bonuses

| Bonus | Implementation and proof |
|---|---|
| W2/01 Duplicate confirmation prevention | Preview UUID sent by UI; database unique confirmation-key index; exact retries return the same document; changed text with same preview conflicts. Backend concurrency/recreation tests and live retry/count checks |
| W2/02 Conceptual/coding rubric selector | Distinct trusted criteria; UI selector affects generation and evaluation; selected rubric persisted and visible in feedback history. Backend, live and browser evidence |
| W2/03 Additional draft comparison | A second draft preserves approved feedback; both display separately. Backend/live checks and browser refresh test |
| W3/01 Dependency-free memory tests | `node --test test/memory-service.test.js` uses only Node built-ins and the memory module; five passing scenarios |
| W3/02 Clear action | Selected-chat clear invokes selected server ID and resets local transcript. Browser and isolation checks; docs distinguish browser state/server history |
| W3/03 Reopen saved history in React | Mongo mode lists conversations and fetches selected history, including after refresh. Browser test and screenshot |

## Submission checklist

- Labeled assignment folders and evaluable stateless/Array/Map/Mongo milestones are present in the existing local submission repository.
- Root workspace manifests/lockfile/ignore/environment example, weekly setup instructions/API contracts and HTTP request examples are included; shared workspace structure is documented.
- At least five exercised scenarios per assignment have sanitized request/response or browser evidence. The live report has 18, 14, 13, 15 and 11 captured exchanges for W2/01, W2/02, W2/03, W3/01 and W3/03 respectively; W3/02 has five dedicated browser scenarios with captured exchanges.
- Real Gemini invocation and actual MongoDB documents are recorded; test doubles/faults are explicitly labeled.
- Restart evidence terminates and starts actual backend processes; raw Conversation/Message documents demonstrate the database representation.
- Documentation explains model versus JavaScript/database responsibilities, UI versus server/model state, RAM lifetime, unbounded context, authorization and same-process concurrency limits.
- Final reports: 25 backend tests, 11 browser tests, two production builds, 71 captured acceptance exchanges and 30 real Gemini calls. See [evidence index](evidence/README.md).

## Remaining scope limits

These are documented classroom constraints, not missing assignment features: no authentication or distributed turn lock, unbounded history, and nontransactional MongoDB pair/metadata and approval/status writes. A partial database write can require repair. Models can still make mistakes; generated feedback remains a human-reviewed draft. The apps have not been deployed publicly.
