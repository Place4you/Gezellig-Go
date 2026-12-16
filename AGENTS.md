# Gezellig Go: agent rules

Repo (PUBLIC): https://github.com/Place4you/Gezellig-Go

Mobile-first web app teaching newly arrived students in the Netherlands survival Dutch. UI language: English.

## Read before working
1. docs/PROGRESS.md (current state)
2. The current task in docs/PLAN.md
3. Only the parts of docs/PROPOSAL.md and docs/ARCHITECTURE.md that the task needs

## Session protocol
1. State the task ID, the files you will touch and how you will verify it. Wait for approval
   if the task is marked [HUMAN] or needs a new dependency.
2. Do ONE task. No extra features, no unrelated refactors.
3. Write or update tests, then run `npm run check` (once it exists).
4. Update docs/PROGRESS.md. Mark [x] in PLAN.md only if every acceptance criterion passed.
5. Report what changed, real command output, and anything not verified.
6. Commit only after the human approves, and push only when asked. Never force-push.

## Hard rules
- Zero cost: no paid APIs, no API keys, no backend, no tracking, no accounts.
- Never claim a test passed without running it.
- Never delete or weaken a test or check to make it pass.
- Every Dutch item you write has "status": "draft". Only the human sets "reviewed".
- Never invent audio licences, Dutch facts or prices. Unsure: write it under Open questions.
- Record choices that change the architecture in docs/DECISIONS.md.
- After two failed attempts at the same problem, stop, log it as blocked and ask.
