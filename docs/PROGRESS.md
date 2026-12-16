# Progress (keep short: move old log entries to PROGRESS_ARCHIVE.md)
Phase: 0
Last done: T02
Next: T03
Blocked: nothing

## Open questions
- Which licence? (T04)

## Log
Format: date | task | what changed | verified how | not verified
2026-12-16 | T01 | Scaffolded Vite 8 + React 19 + TypeScript (strict) with plain CSS variables, folder skeleton from ARCHITECTURE.md and .gitignore | `npm run build` passed; dev server returned HTTP 200 on :5173 | no tests yet (T02); GitHub Pages base path left for T20/T44
2026-12-16 | T02 | `npm run check` = lint + typecheck + content validation + tests + build; added ESLint, Vitest, Testing Library, Zod and `build:release` (fails on drafts); TypeScript pinned to 5.9 because typescript-eslint 8 rejects TS 7 | clean run passed; a deliberate lint error made check exit 1 | GitHub Actions not set up yet (T03)
