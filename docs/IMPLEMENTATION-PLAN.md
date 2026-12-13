# Weeks 2 and 3 implementation plan

Sources: [official assignments](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments). Exact retrieved briefs are in `docs/assignment-briefs/`. Existing week 1 remains independently runnable.

## Architecture and delivery order

Use JavaScript, React/Vite, Express, Mongoose, MongoDB and LangChain Gemini. A root npm workspace shares infrastructure while assignment folders keep prompts, models, services, controllers and UI separate. Bind development servers to localhost. Use synthetic seed data only.

1. Build reusable request validation, controlled errors, environment configuration and a plain-text model invocation service. Provider failures are 502, database failures 500; invalid inputs never invoke the model.
2. Week 2/01: StudyGoal/StudyPlan models; inclusive UTC calendar budgeting; goal CRUD; preview without persistence; confirm an editable draft with goal version checks; React goal and plan controls. Seed React/Hooks/Routing/Redux, 1.5 hours/day, Beginner, deadline four calendar days ahead.
3. Week 2/02: profile, practice-set and answer-review models; separate generation/evaluation prompts; profile creation/selection, practice and saved feedback UI. Validate count 1–10; use saved profile context.
4. Week 2/03: rubric/submission/review models; evidence-grounded draft service; explicit edit/approve UI. Preserve drafts and final feedback separately; reject repeat approval and update submission status. Permit additional drafts without overwriting approvals.
5. Week 3/01: independently selectable stateless, shared Array demonstration and Map services; trace synthetic model inputs; successful turns only; clear one ID; serialize same-ID operations inside a process.
6. Week 3/02: React stable UUID chat records, New Chat and switching, captured originating IDs, loading/error states. Map mode retains no browser persistence.
7. Week 3/03: separate MongoDB conversation/message schemas; indexed chronological queries; insert-only title upsert; await successful-pair writes; list and retrieval APIs; React reopens saved history in Mongo mode.
8. Verify deterministic rules and HTTP contracts with injected model doubles, exercise MongoDB using an ephemeral real server if available, build both UIs, and capture sanitized evidence. Real Gemini invocation and manual browser observations must be explicitly distinguished from automated doubles.

## Acceptance coverage

Each assignment needs at least five scenarios, including bad input, missing records, failed provider calls and successful behavior. Special checks: 5 days/7.5 hours, today/past/>30 dates, no preview writes, stale goal conflict, no empty-output writes, rubric injection boundaries, repeat approval, Map isolation/clear/restart, current prompt exactly once, assistant history included, Mongo restart persistence and timestamp tie ordering.

## Configuration and run experience

Root scripts start each week's API and UI independently. Track `.env.example`, lockfile, API examples, synthetic seed command and exact setup instructions. Keys stay server-side. No automatic deployment or remote publishing.

## Constraints to document

IDs are partition keys, not authentication. Classroom apps are local and single-user. Map/Array state is process-local; all history grows without a token window. Same-process turn serialization does not coordinate multiple servers. MongoDB successful-turn writes can partially fail on standalone MongoDB; do not claim transactions or atomicity. Saved text is an editable approved draft, not independently verified model output. Evidence must report what actually ran, with no fabricated live results.

## Implementation result

All six required assignments and all six optional bonuses are implemented with labeled folders and shared weekly applications. Retained stateless/Array/Map modes preserve the earlier Week 3 milestones. Follow-up work adds persistent retry-safe confirmation, conceptual/coding rubrics, dependency-free memory tests, captured browser exchanges, real backend process restarts, raw synthetic database documents and a real test database outage. Final verification and observed model limitations are recorded in `docs/evidence/README.md` and `docs/RUBRIC-AUDIT.md`.
