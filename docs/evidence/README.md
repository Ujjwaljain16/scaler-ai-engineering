# Verification and evidence

All data is synthetic. Credentials are excluded. All six assignments and all six bonuses are implemented.

| Check | Result | Evidence |
|---|---|---|
| Backend tests | 25 passed | [Tests and memory-stage traces](backend-tests.txt) |
| Browser tests | 11 passed | [Report](browser-tests.txt), [scenario requests/responses](browser/) |
| Production builds | Both passed | [Week 2](build-week2.txt), [Week 3](build-week3.txt) |
| Live acceptance | 71 HTTP checks, 30 real Gemini calls | [Readable report](live-acceptance.md), [JSON](live-acceptance.json) |
| MongoDB persistence | Actual synthetic documents | [Database records](synthetic-database-records.json) |
| Screenshots | Seven real-browser captures using Gemini | [Gallery](#screenshots), [captured exchanges](screenshots/requests.json) |

## Assignment coverage

| Assignment | Features and bonus | Evidence |
|---|---|---|
| Week 2/01 | UTC budget, preview/confirm, stale goals, validation; duplicate-confirm prevention | Live cases 1–18; planner browser test |
| Week 2/02 | Saved profiles/questions/feedback, Beginner/Advanced, partial/incorrect/adversarial answers; conceptual/coding selector | Live cases 19–32; profile/history/selector browser tests |
| Week 2/03 | Rubric-grounded drafts, missing evidence, explicit approval, repeat conflict; additional drafts | Live cases 33–45; approval and refresh browser tests |
| Week 3/01 | Stateless/Array/Map, isolation, clear, failures, actual backend restart; dependency-free Node tests | Live cases 46–60; backend input traces and memory-service tests |
| Week 3/02 | Stable UUIDs, New Chat, switching, pending/error handling; selected-chat clear | Five browser scenarios with captured requests/responses |
| Week 3/03 | Indexed history, upsert/title retention, retrieval, actual backend restart and database outage; UI reopening | Live cases 61–71; database records and refresh browser test |

## Screenshots

Actual app screens with real Gemini responses and synthetic MongoDB data. Click an image to enlarge.

| Study preview | Saved plan | Interview coding rubric |
|---|---|---|
| [![Study preview](screenshots/week2-study-preview.png)](screenshots/week2-study-preview.png) | [![Saved plan](screenshots/week2-study-saved.png)](screenshots/week2-study-saved.png) | [![Coding rubric](screenshots/week2-interview-coding.png)](screenshots/week2-interview-coding.png) |

| Approved project review | Memory tutor | Separate chats |
|---|---|---|
| [![Project review](screenshots/week2-project-approval.png)](screenshots/week2-project-approval.png) | [![Memory tutor](screenshots/week3-memory-tutor.png)](screenshots/week3-memory-tutor.png) | [![Separate chats](screenshots/week3-multi-chat.png)](screenshots/week3-multi-chat.png) |

[![MongoDB history reopened after refresh](screenshots/week3-persistent-history.png)](screenshots/week3-persistent-history.png)

## Reproduce

- `node scripts/verify.js`: backend/browser/build reports; real test MongoDB and controlled model doubles.
- `npm run acceptance`: real Gemini evidence. Controlled empty/failing provider cases are labeled; database-outage cases stop the actual isolated MongoDB process. Backend restart cases terminate and start production backend processes.
- `npm run screenshots`: real Gemini browser captures and sanitized exchanges. Requires root `.env` and installed Chrome. Browser-test screenshots go to ignored `test-results/` separately.

Passing tests establish observed behavior, not guaranteed rubric marks or future model accuracy. Generated prose remains a human-reviewed draft. Local classroom constraints and write-consistency limits are documented in the weekly READMEs.
