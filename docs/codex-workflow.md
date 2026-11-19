# Codex Worker Workflow

Source of truth for how autonomous coding agents (Codex workers) operate in this
repository. Claude acts as lead: it writes the brief, reads the final summary, and
decides acceptance. Everything in between runs on Codex models, routed by **risk
level**, not by role, so the expensive models and tools are only used where they
pay off.

Related: [`AGENTS.md`](../AGENTS.md) (shared rules and canonical facts),
[`.tasks/_template/`](../.tasks/_template/) (handoff file templates),
[`.codex/run-task.sh`](../.codex/run-task.sh) (the driver; it holds the exact role prompts).

---

## 1. Roles and model routing

| Role | Model | Effort | When it runs |
|---|---|---|---|
| Router / planner | GPT 6.1 Sol | low | Only when the lead did not write `plan.md` |
| Implementer | GPT 6 Luna | S: medium · M/L: high | Once; a second attempt runs one effort step higher |
| Tester, Tier A | GPT 6.1 Terra | medium | Every task; CLI checks only, no browser |
| Tester, Tier B | GPT 6.1 Terra | high | Only when `plan.md` says `Test tier: A+B`; computer use allowed |
| Gate, level S | GPT 6 Luna | max | Checklist verification against `evidence.md` |
| Gate, level M | GPT 6.1 Sol | high | Code review; fixes small items itself |
| Gate, level L | GPT 6.1 Sol | xhigh | Review + security + schema/data review |

The **driver** is a plain shell script, not a model. It owns everything that has one
right answer: build, lint, `npm test`, the preview server, the task diff and the scope
check. Models never rerun what the driver already recorded.

Rules that keep this cheap:

- **Effort follows risk.** Nobody starts at a high effort because of their role.
- **Escalate once, never de-escalate.** A retry may raise effort by one step.
- **One gate per task.** Level S is checked by Luna only; levels M and L by Sol only.
  There is no second review layer and no round trip back to the implementer: the gate
  fixes blockers under 40 lines itself and lists the rest for the lead.
- **Skip the router when the plan is known.** If the lead already knows the risk level
  and the file list, it writes `plan.md` itself and the router stage does not run.
- **Fail fast, cheapest first.** lint, build, tests, curl, then browser.
- **Computer use budget.** Tier B only, max 6 screenshots per task, at 375px and 1280px.
- **Loop caps.** implement 2 attempts max, test 2 runs max. When a cap is hit the task
  ends `BLOCKED`.
- **Small changes travel together.** Several level-S changes on disjoint files go in
  one brief, so they share one implementer pass and one gate pass.

---

## 2. Risk levels

Exactly one level per task, written on the `Risk level:` line of `plan.md`.

| Level | Condition (any match raises the level) | Examples in this repo |
|---|---|---|
| **S** | 2 files or fewer; nothing under `api/`, `supabase/`, `.env*`, `vite.config.js`, `vercel.json` | copy in `src/data/translations.js`, Tailwind class tweaks, icon swap |
| **M** | 3 to 6 files, or UI + logic together, or touches `src/chatbot/` | `src/ContactForm.jsx` + footer wiring, chatbot widget behaviour |
| **L** | touches `api/`, `supabase/`, `.env*`, `vite.config.js`, `vercel.json`, auth, rate limiting, or anything that stores personal data | migrations, `api/lead.js`, chat logging, PDPA notices, response headers |

---

## 3. Pipeline

```
Claude (lead)
  |  writes brief.md (and plan.md when the plan is already known)
  v
Router  (Sol, low)             -> plan.md: level, subtasks, test tier   [skipped if plan.md exists]
  v
Driver                         -> snapshots the working tree (the task baseline)
  v
Implementer (Luna)             -> code; appends its commands to evidence.md
  v
Driver                         -> build, lint, npm test, task.diff, scope check
  |  any failure: implementer attempt 2, one effort step higher, then on to the gate
  v
Tester Tier A (Terra, medium)  -> CLI checks against the preview build, PASS/FAIL per item
  |  FAIL once: implementer attempt 2 (if not used yet), then Tier A again
  v
Tester Tier B (Terra, high)    -> [visual] checks only, max 6 screenshots   [only if A+B and A passed]
  v
Gate (per level)               -> review.md, in-place fixes, summary.md
  v
Driver                         -> build, lint, npm test, task.diff, scope check (post-gate)
```

Claude reads `summary.md`. It opens `task.diff` when the status is
`ACCEPTED_WITH_NOTES` on a level-L task, when any acceptance check is `NOT VERIFIED`,
or when `scope-violations.txt` is not empty.

---

## 4. Handoff files

Every task lives in `.tasks/<task-id>/`. Copy `.tasks/_template/` to start.
`<task-id>` is `YYYYMMDD-short-slug`, for example `20261109-lead-form`.

| File | Written by | Purpose |
|---|---|---|
| `brief.md` | Claude | Scope, acceptance checks, **Files allowed**, sources for every fact |
| `plan.md` | Claude or Router | Risk level, test tier, subtasks. 40 lines max |
| `evidence.md` | Implementer, Tester, Driver | Commands, exit codes, trimmed output, driver checks, scope checks |
| `task.diff`, `task-files.txt` | Driver | Only the changes made since the task started |
| `scope-violations.txt` | Driver | Changed paths that are not under `## Files allowed`. Empty means clean |
| `review.md` | Gate | Findings as `file:line`, severity, fix; what was fixed in place |
| `summary.md` | Gate | The file Claude reads. Fixed format, see template |

Acceptance checks in `brief.md` are the contract. A check with no line reference into
`evidence.md` is **not passed**, whatever the prose says. A `[visual]` prefix marks a
check as Tier B (browser) work.

`## Files allowed` is machine-read: one path per bullet, the path first on the line.
A trailing `/` allows a whole folder; `*` works as a glob.

Optional hooks, written by the lead, run by the driver: `pre.sh` before the implementer
and `post-implement.sh` after each attempt. Use them for steps a worker may not run,
such as `npm install` or an image conversion script.

---

## 5. Facts in copy and config

Workers have invented a production domain and misattributed a piece of work before.
Both passed build and lint. So:

- The brief names the source for every fact it asks a worker to write.
- `AGENTS.md` holds the canonical facts (production URL, name spelling, where work
  history and contact details live). Workers read it first.
- The gate treats any URL, date, number, employer or contact detail it cannot trace
  to a named source as a blocker.

---

## 6. Status vocabulary

| Status | Meaning | Lead action |
|---|---|---|
| `ACCEPTED` | All checks have evidence, no blockers | Read summary only |
| `ACCEPTED_WITH_NOTES` | All checks pass, but decisions were made without asking or owner action is needed | Read summary; open `task.diff` if level L |
| `BLOCKED` | A loop cap was hit, a blocker remains or a prerequisite is missing | Read summary and evidence; rewrite brief or unblock |

---

## 7. What workers must know about this repo

- Vite + React 19 SPA deployed on Vercel. Vercel Functions live in `api/` and use the
  Web-standard `export async function POST(request)` signature. `api/_lib/` is shared
  code, not deployed as functions.
- `vite dev` serves `/api/*` through middleware in `vite.config.js`; server-side env
  vars are whitelisted there by prefix (`GEMINI_`, `SUPABASE_`). `vite preview` serves
  static files only, so `/api/*` does not exist on the preview port.
- Secrets are server-side only. Never add a `VITE_` prefixed secret. `.env` is
  git-ignored; `.env.example` documents every variable.
- Database is Supabase. Migrations are plain SQL under `supabase/migrations/`, RLS on
  with no anon policies. The service-role key is used only inside `api/`.
- TH/EN UI strings live in `src/data/translations.js`. Positioning copy lives in
  `src/data/profile.js` and is not changed by workers unless the brief says so.
- `npm run lint` exits 0 on main. Any lint error is a failure.
- Workers do not run builds, installs or servers; the driver does.
- Commits are made by the lead or the owner. Workers never commit, push, or switch branches.
