# Resume portfolio

This repository contains the bilingual Thai and English portfolio and resume site for Pornpon Thanasuwannatarn (Boss), built for HR teams and hiring managers. It presents profile information, work history, selected projects, and contact options.

## Stack

- React 19 and Vite 7
- Tailwind CSS 4
- Vercel for deployment and serverless functions
- Supabase for visitor and contact data when configured

## Local setup

Use Node.js 22. Copy `.env.example` to `.env` and fill in the server-side values needed for local API development. Keep `.env` private and do not commit it.

```sh
npm install
npm run dev
npm run build
npm run lint
npm test
npm run images:optimize
```

## Environment variables

Set values in `.env` for local development or in the deployment environment. This list names variables and their purpose; it contains no credentials.

| Variable | Purpose |
| --- | --- |
| `KNOWLEDGE_API_ORIGIN` | HTTPS origin of the Portfolio Knowledge API bridge; the chatbot asks it first. |
| `PORTFOLIO_BRIDGE_TOKEN` | Server-side token the bridge requires (32+ characters). |
| `ANTHROPIC_API_KEY` | Server-side key for the Claude fallback. |
| `CLAUDE_MODEL` | Optional Claude model override (default `claude-opus-5-5`). |
| `SUPABASE_URL` | Supabase project URL for server-side visitor data. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side service-role access for visitor data. |
| `VITE_CHAT_API_URL` | Optional chatbot endpoint override. |

Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey). Create a Supabase project at [supabase.com](https://supabase.com).

## Project structure

- `src/` — React application, pages, and bilingual content.
- `api/` — serverless API handlers and server-side shared code.
- `supabase/` — database migrations.
- `scripts/` — repository scripts, including image optimization.
- `docs/` — project workflow and data-retention documentation.
- `.codex/` — task driver scripts.
- `.tasks/` — task briefs, plans, and handoff evidence.

## Home page

The home page (`src/home/`) is one scroll-driven shot. `Home.jsx` renders the chapters, `director.js` reads the scroll position each frame and draws one field of points on a canvas, and `formations.js` holds the shapes those points take. Chapters declare their colour field and shapes in `data-room` and `data-scenes` attributes; copy lives in `src/data/story.js` and positioning in `src/data/profile.js`. No animation library is involved, and `prefers-reduced-motion` turns the pinned chapters into ordinary sections.

Palette: Bottle `#0e2a24`, Sheet `#f2f5ec`, Marigold `#f5b301`. Tailwind's blue and slate scales are re-pointed to it in `src/index.css`, which is how the inner pages share it.

## Deployment

The site is deployed on Vercel at [the production URL](https://resume-ecru-five-15.vercel.app). The GitHub repository is [Freshair129/resume](https://github.com/Freshair129/resume).

## Visitor data and privacy

When configured, the site stores visitor-provided details, chat messages, and contact form submissions as described in the [data-retention policy](docs/data-retention.md). The application does not write IP addresses to Supabase or its own files.

## Working with agents

Read the repository rules in [AGENTS.md](AGENTS.md) and the role and task process in [docs/codex-workflow.md](docs/codex-workflow.md).
