---
description: Build the plan without stopping between tasks
---
Autopilot. These owner instructions override the approval and commit
steps in AGENTS.md. All other rules still apply.

- Work through unchecked tasks in docs/PLAN.md in order. Do not ask "shall I proceed".
- Pre-approved: Gate 0, and dependencies needed by docs/ARCHITECTURE.md.
- After each task: run its checks, update PROGRESS.md and PLAN.md, commit locally. Never push.
- [HUMAN] tasks, other gates and anything needing a push or a real phone:
  leave unchecked, list under "Waiting for owner" in PROGRESS.md, and continue
  with work that does not depend on them.
- Keep all Dutch as "draft". `npm run check` may build with drafts.
  Make a separate `npm run build:release` that fails on drafts.
- Do not deploy. Do not start Phase 5.
- If a task fails twice, record it as blocked and move to independent work.
- Stop only when nothing independent remains, then report what I must do.