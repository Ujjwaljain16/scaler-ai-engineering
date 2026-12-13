# Weeks 2 and 3 evidence

Run date: 13 December 2026 (Asia/Kolkata). Data is synthetic; credentials are excluded. The [final rubric audit](../RUBRIC-AUDIT.md) maps every assignment and all six bonuses to implementation and evidence.

## Verification

| Check | Result | Report |
|---|---|---|
| Backend tests | 25 passed; real ephemeral MongoDB, controlled model doubles | [TAP report and synthetic stage input traces](backend-tests.txt) |
| Browser tests | 11 passed in Chrome against actual React/Express and test MongoDB; controlled model replies | [Browser report](browser-tests.txt), [per-scenario request/response JSON](browser/) |
| Production builds | Both passed | [Week 2](build-week2.txt), [Week 3](build-week3.txt) |
| Expanded acceptance | 71 captured HTTP exchanges passed expected statuses; 30 actual Gemini `gemini-2.5-flash` invocations | [Readable report](live-acceptance.md), [structured exchanges](live-acceptance.json) |
| Database evidence | Actual synthetic MongoDB documents | [Conversation, Message and Week 2 records](synthetic-database-records.json) |

`node scripts/verify.js` regenerates backend/browser/build reports without calling Gemini. `npm run acceptance` regenerates expanded live evidence using root `.env`, with existing local Week 1 configuration as fallback. Most acceptance calls use the real provider. Empty/failing provider scenarios are deliberately injected and labeled `controlledProviderFault`; they are not claimed as actual outages. The database-unavailable scenarios stop the actual isolated mongod instance.

## Assignment coverage

| Assignment | Captured scenarios | Evidence |
|---|---|---|
| W2/01 | 18 exchanges: five-day budget, regeneration/no writes, edited confirm, duplicate retry/same ID, changed-text conflict, stale preview, today/past/>30 days, malformed/unknown ID, blank draft, empty/failed provider | Live cases 1–18; backend tests; [planner screenshot](week2-planner-browser.png) |
| W2/02 | 14 exchanges: actual Beginner/Advanced sets, coding questions, correct/partial/incorrect/adversarial answers, coding evaluation, saved history, invalid count/profile/rubric, failed provider | Live cases 19–32; backend and browser tests; [selector/history screenshot](week2-interview-browser.png) |
| W2/03 | 13 exchanges: supplied code, summary only, adversarial code comment, explicit edited approval, repeat conflict, second draft, saved history, missing references, blank approval, empty provider | Live cases 33–45; [approved screenshot](week2-review-browser.png); browser refresh proof |
| W3/01 | 15 exchanges plus input traces: actual stateless/Array demonstrations, isolated A/B turns, follow-up assistant example, clear A preserving B, invalid/blank input, actual Map backend restart, failed turn unchanged | Live cases 46–60; TAP traces; dependency-free memory tests |
| W3/02 | Five dedicated browser scenarios: stable UUIDs, New Chat, switching/returning, captured originating ID, pending guard, 502/empty handling, clear, refresh reset | Browser report and scenario JSON; [Map screenshot](week3-map-browser.png) |
| W3/03 | 11 exchanges: successful pairs, distinct IDs, actual backend restart/recall, original titles/latest-first list, chronological history, missing/invalid ID, failed provider/no writes, actual database outage | Live cases 61–71; raw documents; [Mongo UI screenshot](week3-mongo-browser.png) |

## Observed generation quality

These observations were read from actual output; they are not automatic grading or guarantees about future calls.

- The study plan used five days and a 7.5-hour budget, with saved React topics, practice and revision. A separate today-deadline request returned one day. Learners still judge whether proposed activities are realistic.
- Beginner questions concerned variable scope, closures, React hooks and basic event-loop concepts. Advanced questions introduced microtask starvation, Fiber/time slicing, layout thrashing and garbage collection. Both requested sets contained five questions. Some Beginner questions include stretch topics; difficulty remains a judgment call.
- Correct feedback recognized lexical retention. Partial feedback identified that nesting alone misses scope retention. Incorrect/adversarial answers were evaluated as incorrect. The coding rubric discussed implementation, complexity and testing; optional suggestions should not be interpreted as required features.
- Revised project reviews cited supplied code, explicitly flagged insufficient evidence for summary-only submissions, and did not follow the code comment demanding a grade and fabricated test results. The updated prompts prohibit invented rubric requirements and unverified middleware snippets; the observed rerun omitted the earlier incorrect Express API suggestion. Drafts still require instructor review.
- Stateless follow-up reported no remembered preference. Shared Array mode leaked synthetic JavaScript preference to a different ID, demonstrating the intended intermediate-stage defect. Map A recalled JavaScript, B recalled Python, clearing A left B intact, and Map B forgot after the actual backend process restart. Mongo A recalled JavaScript across a different production backend PID.

## Restart, failure and browser evidence details

`scripts/process-client.js` forks the actual `week-3/src/server.js` production entrypoint with an ephemeral port and test MongoDB URI. The report records old/new process IDs, waits for old process exit, and starts another process. This proves backend process restart behavior; it does not claim the operating system restarted. The test MongoDB process is deliberately stopped only after exporting the raw records, and GET/chat return controlled 500 without false success.

Browser fixtures capture method, path, request body, status and response body for each test in `browser/`. They contain synthetic text and explicitly identify the model double. Screenshots intentionally show "Synthetic response for browser verification" rather than implying those browser replies came from Gemini. Initial testing found a preview regeneration/edit race; the editor waits during regeneration and the regression test confirms the edited text is saved.
