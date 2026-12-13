# Week 2 — MERN learning workspace

Three clearly labeled assignments share one Express API and a React dashboard. Week 1 stays independently runnable.

| Assignment | Implementation | UI tab |
|---|---|---|
| 01 | [Personalized study planner](01-personalized-study-plan/) | Study planner |
| 02 | [Interview preparation](02-ai-interview-preparation/) | Interview practice |
| 03 | [Project reviewer](03-ai-project-reviewer/) | Project reviews |

## Screenshots

Real Gemini responses, synthetic data. Click to enlarge.

| Study plan saved after confirmation | Coding rubric and feedback | Instructor-approved project review |
|---|---|---|
| [![Saved study plan](../docs/evidence/screenshots/week2-study-saved.png)](../docs/evidence/screenshots/week2-study-saved.png) | [![Interview feedback](../docs/evidence/screenshots/week2-interview-coding.png)](../docs/evidence/screenshots/week2-interview-coding.png) | [![Approved project review](../docs/evidence/screenshots/week2-project-approval.png)](../docs/evidence/screenshots/week2-project-approval.png) |

[Preview before saving](../docs/evidence/screenshots/week2-study-preview.png) · [Captured browser requests and responses](../docs/evidence/screenshots/requests.json).

[HTTP 400/502 error evidence](../docs/evidence/screenshots/http-error-responses.png) shows actual tutor API validation and provider failures; the accompanying [raw proof](../docs/evidence/screenshots/extra-proof.json) records the requests and responses.

## Run from the repository root

Requires Node 22.12+, npm, a Gemini key and MongoDB. All commands below run from the root, not this folder.

```powershell
npm ci
Copy-Item .env.example .env  # only when .env does not already exist
# Edit .env: GEMINI_API_KEY, GEMINI_MODEL and MONGODB_URI
npm run db:local            # separate terminal; or use your own MongoDB
npm run seed               # another terminal, once MongoDB is ready
npm run week2:api           # keep running: http://127.0.0.1:3200
npm run week2:ui            # separate terminal: http://127.0.0.1:5172
```

`db:local` runs a real local mongod and downloads its binary on first use. Its database stays in ignored `.cache/dev-mongo` across restarts. Seed inserts synthetic data without deleting existing records. The seed deadline is four days after the first seed run; edit the goal when it expires.

The Vite proxy forwards `/api` to Express. Keys never enter the browser. Shared dependencies, `.gitignore` and `.env.example` live at the root. Do not deploy this unauthenticated classroom app publicly.

## API contracts

All requests/responses use JSON. IDs are MongoDB ObjectId strings. Creation routes return 201; reads/updates return 200. Errors are `{ "error": "..." }`: 400 validation, 404 missing record, 409 stale/conflicting state, 502 provider failure/empty or oversized answer, 500 database/internal failure.

| Method and path | Body / result |
|---|---|
| POST `/api/goals` | `{title, topics: [string], deadline: "YYYY-MM-DD", hoursPerDay: number, proficiency}` → goal |
| GET `/api/goals` | goals |
| PATCH `/api/goals/:id` | same complete goal fields → updated goal |
| POST `/api/plans/preview` | `{goalId}` → `{goalId, days, availableHours, goalVersion, previewId, generatedPlan}`; no writes |
| POST `/api/plans/confirm` | `{goalId, goalVersion, generatedPlan, previewId?}` → saved plan with `source: "ai"`; retry returns same document (201); no model call |
| GET `/api/plans` | saved plans |
| POST `/api/profiles` | `{role, experienceLevel, topics: [string]}` → profile |
| GET `/api/profiles` | profiles |
| POST `/api/practice/generate` | `{profileId, questionCount: 1..10, rubric?}` → saved `{profileId, questionsText, rubric, ...}` |
| POST `/api/practice/review` | `{profileId, question, answer, rubric?}` → saved `{profileId, question, answer, feedback, rubric, ...}` |
| GET `/api/profiles/:id/reviews` | saved reviews, newest first |
| POST `/api/rubrics` | `{title, criteria: [{name, description}], assignmentInstructions}` → rubric |
| GET `/api/rubrics` | rubrics |
| POST `/api/submissions` | `{rubricId, projectName, summary, codeExcerpt?}` → pending submission |
| GET `/api/submissions` | submissions |
| POST `/api/submissions/:id/reviews` | `{}` → draft review |
| GET `/api/submissions/:id/reviews` | all drafts and approved reviews |
| PATCH `/api/reviews/:id/approve` | `{finalFeedback}` → approved review; repeat is 409 |

Proficiency/experience values: Beginner, Intermediate, Advanced. Topics must be nonempty. Text fields are trimmed and bounded; confirmed plans/final feedback are capped at 50,000 characters. Date budgeting includes today and deadline using UTC calendar days, never browser-local elapsed hours. Confirm rechecks current dates and saved goal version. Approval preserves the original draft.

## Responsibility and limits

Gemini produces day-wise plans, questions, answer evaluations and evidence-based draft reviews. JavaScript enforces date arithmetic, schemas, reference lookups, lifecycle transitions and persistence. Every call loads saved records. User fields are JSON data in a separate message; prompt boundaries reduce injection risk but output quality needs human review. The app does not independently verify generated time allocations or question counts.

This is a local single-user app without login. Same-process queues serialize goal edits/confirms and review approval. They do not provide distributed locking. Approving a review and marking its submission reviewed are separate MongoDB writes: a database failure between them can leave inconsistent status.

## Bonuses

All three Week 2 bonuses are included:

- **Retry-safe confirmation:** the UI sends the preview's UUID. A unique MongoDB confirmation-key index ensures retries save one plan, including after app restart. Reusing the same preview with different text returns 409. Legacy requests without `previewId` deduplicate identical goal/version/text. A fresh preview UUID permits an intentional new draft; dates and goal version are revalidated on every request. Replays keep the 201 response contract and return the original document.
- **Interview rubric selector:** `rubric` is `conceptual` (default) or `coding`; unknown values return 400. Conceptual criteria assess definitions, mental models and explanations. Coding criteria assess implementation, edge cases, complexity and testing. The UI applies the selected rubric to question generation and evaluation, and saved sets/reviews retain it.
- **Additional review drafts:** generate another draft without overwriting an approved review; both remain visible after refresh.

## Verification and evidence

From root: `npm test`, `npm run test:browser`, `npm run build`. Browser tests use installed Chrome; install it or adjust `channel` in `playwright.config.js`. Tests start ephemeral real MongoDB and need a download on first use. They use model doubles. `npm run acceptance` writes [live Gemini evidence](../docs/evidence/live-acceptance.md). `npm run screenshots` captures the real Gemini browser galleries. See [test results and coverage](../docs/evidence/README.md) and [request examples](requests.http).
