# Progress (keep short: move old log entries to PROGRESS_ARCHIVE.md)
Phase: 4
Last done: QA fixes + review enrollment (GG-REVIEW-001)
Next: T44 public deploy check on a phone; GATE 2/3
Blocked: T14 audio, T13 native review

## Waiting for owner
- T04: choose a licence for code and content ([HUMAN]).
- T13: native or fluent speaker must review Module 3 ([HUMAN]). Use `npm run review:export`, fill the comment column with "approved", then `npm run review:import -- --file <csv> --reviewer "Name" --write`.
- T14: Piper and a Dutch voice model are not installed here, and the voice licence must be chosen and recorded. Script is ready: `npm run audio -- --model <voice.onnx>` (add `--dry-run` first).
- GATE 1: listen to all audio (needs T14 first).
- GATE 2: play lesson 1 on a real phone.
- GATE 3: finish the whole module on a phone.
- T44: deploy to Netlify and check the public link on a phone. Netlify builds from the repo, so it needs a push (autopilot never pushes); the site also needs redeploying after the root-base fix.

## Open questions
- Which licence? (T04)
- Module 3 Dutch wording and pronunciation tips need native review (T13).

## Log
Format: date | task | what changed | verified how | not verified
2026-12-16 | T01 | Scaffolded Vite 8 + React 19 + TypeScript (strict) with plain CSS variables, folder skeleton from ARCHITECTURE.md and .gitignore | `npm run build` passed; dev server returned HTTP 200 on :5173 | no tests yet (T02); GitHub Pages base path left for T20/T44
2026-12-16 | T02 | `npm run check` = lint + typecheck + content validation + tests + build; added ESLint, Vitest, Testing Library, Zod and `build:release` (fails on drafts); TypeScript pinned to 5.9 because typescript-eslint 8 rejects TS 7 | clean run passed; a deliberate lint error made check exit 1 | GitHub Actions not set up yet (T03)
2026-12-16 | T03 | Added `.github/workflows/check.yml` (npm ci + npm run check on push and pull request) | not verified: a green run needs a push, and autopilot never pushes | green run pending owner push
2026-12-16 | GATE 0 | MVP scope and target user (students) confirmed | owner autopilot pre-approval, recorded in DECISIONS.md | no human review this session
2026-12-16 | T10 | Zod schemas for items, lessons, drills and boss; pure validator in `src/lib/content-validation.ts`; fs script; 8 validator tests | `npm run check` passed (9 tests), covering missing fields, duplicate ids, broken links and drafts in release mode | audio file existence not checked yet (T14)
2026-12-16 | T11 | Drafted Module 3 "Boodschappen": 4 lessons, 25 items incl. cashier replies, all status draft, with drills and boss nodes | `npm run validate:content`: 25 items, 4 lessons OK; `build:release` fails on the drafts as intended | Dutch wording and pronunciation tips not natively reviewed (T13)
2026-12-16 | T12 | CSV review sheet export/import (`src/lib/review-sheet.ts`, `scripts/review-sheet.ts`); import is a dry run unless `--write`, and only "approved" comments set reviewed | `npm run check` passed (16 tests, incl. CSV escaping, round-trip, approvals, unknown ids); export and dry-run import ran end to end | native review itself is T13 (owner)
2026-12-16 | T14 | Wrote `scripts/generate-audio.ts` (Piper normal and slow, ffmpeg to mp3, `--dry-run`, `--only`, `--force`) | dry run printed the expected piper/ffmpeg commands; `npm run check` passed | no audio files generated: Piper, a Dutch voice model and its licence are missing (owner)
2026-12-16 | T20 | App shell with hash routing (`src/lib/hash-router.ts`), bottom nav, mobile-first layout, placeholder pages, Vite base `/Gezellig-Go/` | `npm run check` passed (24 tests, incl. route parsing and App routing); dev server returned HTTP 200 at `/Gezellig-Go/` | real phone layout not checked (GATE 2)
2026-12-16 | T21 | Typed content loader (`src/lib/content.ts`), lesson hook, phrase cards with register/critical/draft badges, audio buttons (file + Dutch voice fallback), home lesson list | `npm run check` passed (30 tests, incl. lesson cards and audio fallback states) | audio files do not exist yet (T14), so fallback is what plays; phone not checked (GATE 2)
2026-12-16 | T22 | Record and compare with MediaRecorder (`src/components/RecordButton.tsx`), local playback and retry, mic-denied and unsupported states | `npm run check` passed (33 tests, incl. denied, unsupported, record/stop/playback) | real microphone not tested (needs a phone, GATE 2); recording stays on the device
2026-12-16 | T23 | Three drill types (listen multiple-choice, translate typing, word order) with DrillCard wiring in the lesson, pure helpers and styles | `npm run check` passed (43 tests, incl. correct/wrong for each drill and deterministic shuffling) | real touch interaction not checked (GATE 2)
2026-12-16 | T24 | Boss fight reducer and UI (`src/features/lesson/boss.ts`, `BossFight.tsx`): node progress, 2-mistake fail rule, unexpected reply and "Please repeat", reset; content passRule aligned | `npm run check` passed (50 tests, incl. pass, fail, repeat and reset) | real dialogue with a cashier not tested (GATE 2)
2026-12-16 | T30 | Versioned localStorage progress (`src/lib/progress.ts`) with Zod schema, backup of corrupt data, blocked-storage fallback, export/import and reset-capable defaults | `npm run check` passed (58 tests, incl. corrupt JSON, wrong version, blocked storage, import errors) | export/import UI not wired into a page yet
2026-12-16 | T31 | Leitner scheduling and queues (`src/lib/review.ts`): box intervals 0/1/3/7/14 days, mistake deck, due list, review queue | `npm run check` passed (64 tests, incl. fake-clock scheduling, box cap, due order) | review page UI not built yet
2026-12-16 | T03 | CI green run confirmed by owner: workflow `check` #1 on e3b53d0 completed successfully in 24s | GitHub Actions page shows the successful run on main | none
2026-12-16 | T32 | Passport page and stamp rule (`src/lib/passport.ts`): lesson stamps + module stamp when all lessons complete; boss pass now saves progress and awards stamps | `npm run check` passed (71 tests, incl. stamp rule, passport page states and boss-to-progress wiring) | stamp visuals not checked on a phone (GATE 2)
2026-12-16 | T33 | Emergency sheet: 112 call link, huisarts note, every must-know phrase with normal/slow audio, dev-only draft warning | `npm run check` passed (73 tests, incl. the 112 link and the must-know list) | emergency wording not natively reviewed (T13); real call not tested
2026-12-16 | T34 | Lessons 2-4 render through the same LessonPage from content only, no new components | `npm run check` passed (74 tests, incl. a render test for m3-l2/l3/l4) | phone check still pending (GATE 3)
2026-12-16 | T40 | Added vite-plugin-pwa: web manifest, SVG icons, service worker precaching all build assets and future mp3 audio | `npm run check` passed (74 tests); build emits `sw.js`, `manifest.webmanifest` and 9 precache entries (342 KiB) | airplane-mode behavior not verified: needs a phone or a real browser
2026-12-16 | T41 | Accessibility pass: darker accent text for AA contrast (h1, active nav, must-know badge), Dutch text shown automatically after answering a listen drill, all controls native buttons/links with labels | `npm run check` passed (75 tests, incl. text-after-answer) | screen reader and real keyboard focus not tested on a device
2026-12-16 | T43 | About page (privacy, credits, licences, disclaimer) with a home link and route; done out of order while the Playwright browser downloaded | `npm run check` passed (76 tests, incl. About page content) | licence section still waits for the owner's choice (T04)
2026-12-16 | T42 | Playwright e2e: full lesson 1 flow to a passport stamp, plus an offline test; `npm run test:e2e` | `npm run test:e2e`: 2 passed in Chromium | not run in CI (needs a push); phone not tested (GATE 2/3)
2026-12-16 | T40 | Offline behavior verified by the e2e test: with the browser offline after one load, home, lesson and emergency sheet still open from the service worker cache | `npm run test:e2e`: offline test passed | real phone airplane mode still belongs to GATE 2/3
2026-12-17 | T44 (part) | Switched Vite base from `/Gezellig-Go/` to `/` for Netlify; added `netlify.toml` (build `npm run build`, publish `dist`, Node 22); Playwright URLs moved to the root; ARCHITECTURE, DECISIONS and PLAN updated | `npm run check` passed (76 tests, build precaches 9 entries); preview at http://localhost:4173/ rendered the home page with no console or page errors; `npm run test:e2e`: 2 passed | the public Netlify site still needs a redeploy (push) and a phone check
2026-12-17 | QA | Review system built (self-assessed Again/Got it on the existing Leitner engine); intervals now 1/2/4/8/16 days; blocked-storage crash fixed; focus ring, Show text target and lesson-card names fixed; production draft notice; iOS voiceschanged handling; PNG PWA icons | npm run check passed (20 files, 92 tests; build precaches 13 entries); npm run test:e2e 2 passed; audit suite 63 passed | real phone, iOS and recorded audio still need the owner
2026-12-17 | QA | GG-REVIEW-001 fixed: passing a boss fight now enrolls all lesson phrases in Review (box 0, due in 1 day, idempotent, existing schedules and schema v1 preserved); removed the redundant dev-only emergency notice | npm run check passed (21 files, 100 tests); npm run test:e2e 2 passed; audit suite 64 passed | real phone still needs the owner
