# Autonomous implementation control

Mission: implement the QA audit findings for Gezellig Go.
Status: **mission complete for all safely implementable tasks** (2026-12-17).
Some items are owner-dependent and stay deferred (see below).

Owner decisions locked in and preserved:
- Spaced repetition intervals: 1, 2, 4, 8, 16 days.
- Passport stamp on successful Boss Fight completion (no 80% rule, no critical-phrase rule).
- Complete Review system instead of the placeholder.
- Existing learner progress and saved data preserved (no reset, no schema migration).

## Findings and status

| ID | Finding | Result | Status |
|---|---|---|---|
| GG-QA-001 | Review page placeholder | Full self-assessed review session built on the existing Leitner engine | VERIFIED |
| GG-QA-002 | Leitner intervals | Now 1/2/4/8/16 days | VERIFIED |
| GG-QA-003 | Stamp rule | Boss-success rule verified by 4 new tests; no source defect found | VERIFIED |
| GG-QA-004 | Stale docs | PROGRESS header, ARCHITECTURE, DECISIONS, PROPOSAL updated | VERIFIED |
| GG-QA-005 | Hash-router comment | Now describes static hosting generically (Netlify/GitHub Pages) | VERIFIED |
| GG-QA-006 | No recorded audio | Fallback improved (nl-NL preference, delayed voices, speak errors); recorded audio deferred | DEFERRED (owner) |
| GG-QA-007 | SVG-only PWA icons | 192/512 PNG + maskable PNGs generated from the existing SVGs; manifest updated | VERIFIED |
| GG-QA-008 | Blocked localStorage | Safe storage resolution; no default-parameter access; throwing getter test added | VERIFIED |
| GG-QA-009 | "Show text" 21px | Uses `.btn .btn--outline` (44px target) | VERIFIED |
| GG-QA-010 | Invisible keyboard focus | Global focus uses an outline that card shadows cannot override | VERIFIED |
| GG-QA-011 | Card accessible name | Explicit `aria-label` with mission, phrase count and completion | VERIFIED |
| GG-QA-012 | Draft content notice | Production notice on lesson and emergency pages (content status unchanged) | VERIFIED |
| GG-QA-013 | iOS voice loading | Waits for `voiceschanged` (1s max) before deciding no Dutch voice exists | IMPLEMENTED (device check manual) |
| Content | Module 3 vs proposal | Analysis done; no phrases added (need native review + audio) | DEFERRED |

## Files changed

Source:
- `src/lib/progress.ts` - safe storage resolution (`safeStorage`), optional storage parameter.
- `src/lib/review.ts` - intervals `[1, 2, 4, 8, 16]`.
- `src/features/review/ReviewPage.tsx` - complete review session (rewritten).
- `src/components/AudioButton.tsx` - async fallback, nl-NL voice preference, delayed voices, speak error handling.
- `src/components/DraftNotice.tsx` - new production draft notice.
- `src/components/HomePage.tsx` - explicit card `aria-label`.
- `src/features/lesson/ListenDrill.tsx` - "Show text" uses the button design.
- `src/features/lesson/LessonPage.tsx` - renders the draft notice.
- `src/features/emergency/EmergencyPage.tsx` - renders the draft notice.
- `src/index.css` - focus outline, review styles, draft notice styles.

Config/assets:
- `vite.config.ts` - manifest PNG icons (plus the pre-existing uncommitted Vitest exclude from the audit).
- `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-192.png`,
  `public/icon-maskable-512.png` - new, rendered from the existing SVGs.

Tests (none weakened):
- `tests/progress.test.ts` - added throwing-localStorage-getter test.
- `tests/review.test.ts` - adapted the due-date test to the owner-approved intervals (same assertions).
- `tests/review-page.test.tsx` - new, 8 tests (empty queue, reveal, Got it, Again, full session,
  unknown ids, save failure, refresh persistence).
- `tests/passport-flow.test.tsx` - new, 4 tests (fail, incomplete, success + refresh, existing stamps kept).
- `tests/draft-notice.test.tsx` - new, 2 tests.
- `tests/audio-button.test.tsx` - added delayed-voices (iOS) test.
- `tests/audit.spec.ts` - replaced the placeholder review test with 2 real review tests; added a production
  draft-notice test.

Documentation:
- `docs/AUTONOMOUS_IMPLEMENTATION.md` (this file), `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`,
  `docs/DECISIONS.md`, `docs/PROPOSAL.md`, `docs/IMPLEMENTATION_PREPARATION.md` (status note).

Not changed: `src/lib/passport.ts`, `src/features/passport/PassportPage.tsx`, boss engine/UI, content JSON,
existing tests' assertions.

## Test results (exact)

| Command | Result |
|---|---|
| `npm run check` | exit 0 - ESLint clean, tsc clean, content OK (25 items, 4 lessons), Vitest 20 files / 92 tests passed, build OK (13 precache entries, 363.89 KiB) |
| `npm run test:e2e -- --output test-results/playwright-artifacts` | exit 0 - 2 passed |
| `npx playwright test --config playwright.audit.config.ts --output test-results/playwright-artifacts` | exit 0 - 63 passed (was 58 passed / 3 failed before the fixes) |

Manifest verified in `dist/manifest.webmanifest`: start_url "/", scope "/", SVG + 192/512 PNG + maskable PNG icons.

## Content check (Module 3 vs proposal)

- `tasje` (bag): present (m3-kassa-1/2/6).
- `pinnen` (pay by card): present (m3-kassa-4, m3-kas-2, m3-kas-3).
- receipt (`bon` / `bonnetje`): present as "Wilt u de bon?" (m3-kas-4).
- `bonuskaart`: the brand-specific word is absent; `klantenkaart` (loyalty card, m3-kas-1) covers the concept.
- `studentenkorting`: missing.
Decision: do not add new phrases now. They need native-speaker review (owner T13) and audio (T14); adding
unreviewed Dutch to a beginner course would break the project's draft-review rules. Recommended later:
add "Is er studentenkorting?" to the checkout lesson after native review, with audio and a drill.

## Deferred / owner-dependent

- **Recorded audio (GG-QA-006):** needs Piper, a Dutch voice model and a voice licence (owner T14). Exact
  command: `npm run audio -- --model <voice.onnx>` (dry run first). No unlicensed audio was introduced.
- **iOS voice loading (GG-QA-013):** implemented and unit-tested with a simulated late-voices event; a real
  iPhone test is still required.
- **Native review (T13):** all 25 items remain draft; the app now says so in production.
- **Phone testing:** GATES 2 and 3.
- **Deployed site:** the Netlify site still serves the previous build until the changes are pushed; not part
  of this mission (no push allowed).

## Progress log

- 2026-12-17 - Mission started. Read `docs/IMPLEMENTATION_PREPARATION.md`, `docs/QA_AUDIT_MASTER.md`,
  `test-results/QA_AUDIT_REPORT.md`, `test-results/QA_AUDIT_PROGRESS.md`, source and git status.
  Control document created.
- 2026-12-17 - Phase 1: fixed GG-QA-009 (button), GG-QA-010 (focus outline), GG-QA-011 (aria-label),
  GG-QA-005 (comment).
- 2026-12-17 - Phase 2: `safeStorage()` in progress.ts; added throwing-getter regression test.
- 2026-12-17 - Phase 3: intervals `[1, 2, 4, 8, 16]`; adapted one due-date test; 15 targeted tests pass.
- 2026-12-17 - Phase 4: rebuilt the Review page; 8 new unit tests; updated audit review tests.
- 2026-12-17 - Phase 5: 4 passport tests added; no source defect found.
- 2026-12-17 - Phase 6: AudioButton improvements + iOS test; production draft notice; 6 targeted tests pass.
- 2026-12-17 - Phase 7: generated PNG icons, updated the manifest and documentation.
- 2026-12-17 - Final regression: `npm run check` green (92 tests), e2e 2 passed, audit suite 63 passed.
  Final code review done; mission complete for implementable items.

## Current phase and next action

All phases complete. Next action for the owner: review the changes, then push when ready (the mission
forbids pushing), followed by a real phone check and native review of the Dutch content.
