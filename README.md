# AI Engineering — Scaler School of Technology

Coursework in JavaScript, with a separate folder and README per week.

| Week | Topic | Folder |
|---|---|---|
| 1 | Gemini SDK, LangChain, Tavily search and tool-using agents: six Express backends | [week-1](week-1/) |
| 2 | Three MERN apps: study planning, interview practice and instructor-approved project reviews | [week-2](week-2/) |
| 3 | Stateless → Array → Map → MongoDB conversation memory, with a React multi-chat UI | [week-3](week-3/) |

Weeks 2/3 use a root npm workspace. Start with `npm ci`, configure the root `.env` from [.env.example](.env.example), then follow the weekly run instructions. `npm run db:local` supplies a local MongoDB with disk persistence; an existing MongoDB also works. Week 1 retains its original standalone setup.

- [Implementation plan](docs/IMPLEMENTATION-PLAN.md)
- [Official briefs, retained locally](docs/assignment-briefs/)
- [Verification and evidence](docs/evidence/README.md)
- [Assignment source](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments)

Keys stay in ignored `.env` files. Use synthetic data and localhost: these classroom apps do not implement authentication.
