# Plan
Mark [x] only when all criteria pass. Do tasks in order. A GATE needs human approval.

## Phase 0: Foundation
- [x] T01 Scaffold Vite + React + TS. Done: app runs and builds; .gitignore present.
- [x] T02 `npm run check` = lint, typecheck, content validation, tests, build.
      Done: passes clean and fails on a deliberate error.
- [x] T03 GitHub Actions runs check on push. Done: green run.
- [ ] T04 [HUMAN] Choose a licence for code and content (no licence means others may not reuse it).
- [x] GATE 0 [HUMAN]: confirm MVP scope (target user: students).

## Phase 1: Content
- [x] T10 Zod schemas and validator. Done: rejects missing fields, duplicate ids, broken links.
- [x] T11 Draft Module 3 (4 lessons, about 25 items, include likely cashier replies).
      Done: validates; everything is "draft".
- [x] T12 Export a review sheet (CSV: id, nl, en, register, comment) and import approvals.
- [ ] T13 [HUMAN] Native or fluent speaker reviews Module 3.
- [ ] T14 Audio script (normal and slow). Done: every item has both files; licence recorded.
- [ ] GATE 1 [HUMAN]: listen to all audio.

## Phase 2: One complete lesson
- [x] T20 App shell, routing that works on the chosen host, mobile layout.
- [x] T21 Hook and phrase cards with audio.
- [x] T22 Record and compare, including mic-denied state.
- [x] T23 Three drill types with tests.
- [x] T24 Boss fight engine with unexpected reply and "please repeat". Done: tests for pass and fail.
- [ ] GATE 2 [HUMAN]: play lesson 1 on a real phone.

## Phase 3: Retention and rest of MVP
- [x] T30 Saved progress with versioning and corrupt-data handling.
- [x] T31 Leitner review queue and mistake deck. Done: tests with a fake clock.
- [x] T32 Passport and stamp rule.
- [x] T33 Emergency sheet.
- [x] T34 Lessons 2-4 wired up from data only (no new components).
- [ ] GATE 3 [HUMAN]: finish the whole module.

## Phase 4: Release and test
- [x] T40 PWA offline. Done: lesson and emergency sheet work in airplane mode.
- [x] T41 Accessibility: keyboard, contrast, labels, text for all audio after answering.
- [x] T42 End-to-end test of one lesson.
- [x] T43 About page: privacy, credits, licences, "not medical or legal advice".
- [ ] T44 Deploy to Netlify (https://gezelliggo.netlify.app). Done: public link works on a phone.
- [ ] GATE 4 [HUMAN]: test with 5-10 newcomers, record results, decide go / change / stop.

## Phase 5: Expansion (only after Gate 4)
One module at a time: draft, human review, audio, data, test.
