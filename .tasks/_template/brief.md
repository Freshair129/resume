# <task-id> — <title>

Written by: lead (Claude)
Date: YYYY-MM-DD

## Goal
One paragraph. What the owner gets when this is done.

## Scope
- In: ...
- Out: ...

## Files allowed
Machine-read by the driver: one path per bullet, path first. A trailing `/` allows a
folder, `*` is a glob. Anything else is off limits.
- src/...
- api/...

## Sources for facts
Every URL, date, number, name or contact detail the worker must write, and the file it comes from.
- ...

## Acceptance checks
Each line must be verifiable by a command or a browser observation.
Prefix browser-only checks with `[visual]`.
- [ ] `npm run build` exits 0
- [ ] `npm run lint` exits 0
- [ ] `npm test` exits 0
- [ ] ...
- [ ] [visual] ...

## Constraints
- No new UI libraries. No TypeScript.
- No `VITE_` prefixed secrets. Do not edit `.env`.
- Do not change copy in `src/data/profile.js`.

## Owner prerequisites
Env vars, accounts or data the owner must provide before the task can be verified.
- ...
