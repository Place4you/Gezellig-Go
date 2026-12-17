# Implementation preparation

> Update 2026-12-17: the owner decided D1/D2/D3 (complete Review system, 1/2/4/8/16 day
> intervals, boss-pass stamp rule). They are implemented; see
> `docs/AUTONOMOUS_IMPLEMENTATION.md` for the current status.

Date: 2026-12-17
Purpose: verify the QA audit findings against the current source, map dependencies, propose the
safest implementation approach and a sequence. **No code is implemented in this phase.**

Inputs read: `test-results/QA_AUDIT_REPORT.md`, `test-results/QA_AUDIT_PROGRESS.md`,
`docs/PROPOSAL.md`, `docs/PLAN.md`, `docs/ARCHITECTURE.md`, plus the source files listed per
finding below.

Method: every finding was re-checked directly in the working tree (file contents, line numbers
and git state), not only in the report. Verdicts: **confirmed**, **suspected** or **recommendation**.

---

## 1. Git state verification (task 6)

`git status -sb`:

```
## main...origin/main
 M vite.config.ts
?? docs/QA_AUDIT_MASTER.md
?? playwright.audit.config.ts
?? tests/audit.spec.ts
```

- `main` is **in sync with `origin/main`** at `254ce3e` ("UI/UX pass..."): nothing is ahead or behind.
- `test-results/` is gitignored (`.gitignore` lines 8-10: `test-results`, `playwright-report`), so the audit
  report, screenshots and logs do not show up in git.
- The audit produced exactly one tracked-file change, and it is still uncommitted:

```diff
--- a/vite.config.ts
+++ b/vite.config.ts
@@ -41,6 +41,7 @@ export default defineConfig({
   test: {
     environment: 'jsdom',
     setupFiles: './tests/setup.ts',
-    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
+    // Playwright specs are not Vitest tests (audit.spec.ts runs via playwright.audit.config.ts).
+    exclude: [...configDefaults.exclude, 'tests/e2e/**', 'tests/audit.spec.ts'],
   },
 })
```

**Does this match the progress log?** Yes. `QA_AUDIT_PROGRESS.md` (Phase 11 / final note) says the only
config change was "one line in `vite.config.ts` adding `tests/audit.spec.ts` to the Vitest exclude list".
The diff shows exactly one functional line changed (plus one explanatory comment). No other configuration,
source or existing test file is modified.

`docs/QA_AUDIT_MASTER.md` is untracked: it was supplied outside git. `playwright.audit.config.ts` and
`tests/audit.spec.ts` are new untracked audit files. Nothing was committed or pushed during the audit.

---

## 2. Verification of the 13 findings (task 1)

| ID | Finding (short) | Current source evidence | Verdict |
|---|---|---|---|
| GG-QA-001 | Review queue missing | `src/features/review/ReviewPage.tsx` = heading + "Your review queue is coming soon." only; engine exists in `src/lib/review.ts` | Confirmed |
| GG-QA-002 | Leitner intervals differ from proposal | `src/lib/review.ts:6` `boxIntervalsInDays = [0, 1, 3, 7, 14]`; `docs/PROPOSAL.md:34` says 1, 2, 4, 8, 16 | Confirmed |
| GG-QA-003 | Stamp rule differs from proposal | `src/lib/passport.ts:38-44` awards stamps from completed lessons; `src/features/lesson/LessonPage.tsx:25-29` completes on boss pass only; `docs/PROPOSAL.md:36` wants 80% boss + every critical item correct | Confirmed |
| GG-QA-004 | Stale PROGRESS header | `docs/PROGRESS.md:2-5`: "Phase: 0 / Last done: T42 / Next: T44" while T43 is done and T44 is partly done | Confirmed |
| GG-QA-005 | Hash-router comment says GitHub Pages | `src/lib/hash-router.ts:9-11` comment; hosting is Netlify (`docs/ARCHITECTURE.md`, `netlify.toml`) | Confirmed |
| GG-QA-006 | No audio files | `public/` contains only `icon.svg` and `icon-maskable.svg`; no `public/audio/`; `AudioButton.tsx:78` builds `BASE_URL + src`; fallback at lines 20-42; `piper`/`ffmpeg` are not installed | Confirmed |
| GG-QA-007 | SVG-only PWA icons | `vite.config.ts` manifest icons: `icon.svg`, `icon-maskable.svg`, both `sizes: 'any'` | Confirmed |
| GG-QA-008 | Blocked storage blanks the app | `src/lib/progress.ts:38` and `:62` default parameters read `window.localStorage` before the `try` blocks (lines 40 / 64); `src/App.tsx` has no error boundary | Confirmed |
| GG-QA-009 | "Show text" is 21px | `src/features/lesson/ListenDrill.tsx:31-33` plain `<button>`; measured 75x21 at 360px | Confirmed |
| GG-QA-010 | No visible focus on cards | `src/index.css:88-91` global `:where(...):focus-visible` sets `outline: none` + box-shadow; `.lesson-card` (line 365) and `.about-link` (line 432) set their own box-shadow later with equal specificity | Confirmed |
| GG-QA-011 | Card accessible name lacks a space | `src/components/HomePage.tsx`: adjacent spans `lesson-card__mission` and `lesson-card__meta` produce "...supermarket.6 phrases" | Confirmed (minor) |
| GG-QA-012 | Draft content served without notice | `src/components/PhraseCard.tsx:13` and `src/features/emergency/EmergencyPage.tsx:15` gate warnings on `import.meta.env.DEV`; all 25 items are `draft` | Recommendation (confirmed state) |
| GG-QA-013 | iOS voices may load late | `src/components/AudioButton.tsx:28-35` calls `getVoices()` synchronously, no `voiceschanged` handling | Suspected (device needed) |

All 13 findings are reproducible from the current tree. Only GG-QA-013 remains unverified because it
needs an iPhone/iPad; it is labeled suspected, not a defect.

---

## 3. Dependency map (task 2)

```
Independent quick fixes
  010 (focus CSS) ── 009 (Show text) ── 011 (card name) ── 005 (comment)
  008 (storage guard) ── independent, but shares progress.ts with 001/003
  007 (PWA icons) ── independent

Review / progress cluster (decide first)
  002 (interval set) ──► 001 (review UI) ──► 003 (stamp rule)
                        └── both may touch the progress schema

Audio / content cluster
  006 (real audio, owner) ──► 013 (iOS voice handling loses urgency)
  006 ──► 012 (draft notice stays until 13 native review)

Docs
  004 (stale status) ── do last, after the phase moves
```

Notes:
- **010 and 009** both touch focus/button styling in different files (`index.css` vs `ListenDrill.tsx`);
  they can be one small PR.
- **008, 001 and 003** all touch `src/lib/progress.ts` (storage access, review state, maybe a schema
  field). Do 008 first (no schema change), then 001, then 003 only if approved.
- **002** is a one-constant change but it changes review behavior, so it must be decided before the
  review UI is built on top of it.
- **006** unblocks nothing technically (the fallback works) but it is the only way to satisfy the
  proposal's normal + slow audio and to make 013/test pronunciation meaningful.
- **012** should ship while content is draft, then be removed after native review (T13).

---

## 4. Safest implementation approach per finding (task 3) and complexity (task 7)

### GG-QA-001 - Review queue UI (Medium)
Safest approach: build a minimal, self-graded review flow instead of new drill machinery.
- Read queue with `reviewQueue(loadProgress(), new Date())` (already implemented).
- Show one item at a time with a review card (Dutch, English, Play/Slow via `AudioButton`).
- Two actions: "Again" and "Got it", calling `scheduleItem(progress, id, correct, now)` and
  `saveProgress(next)`; update local state like `LessonPage` does.
- Empty state ("Nothing due yet - finish a lesson first") and a done state.
- Files: `src/features/review/ReviewPage.tsx` (only file), reusing `review.ts`, `progress.ts`,
  `content.ts`, `AudioButton.tsx`, `PhraseCard` styles.
- Risk: product decisions (see section 6). No existing test asserts the placeholder text except the
  audit spec; `tests/audit.spec.ts` line "review page is only a placeholder" must be updated when the UI lands.
- Complexity: **Medium** (UI + state + owner decisions), low technical risk.

### GG-QA-002 - Leitner intervals (Low)
Safest approach: decide the canonical interval set, then change only `boxIntervalsInDays` in
`src/lib/review.ts:6`. Existing `tests/review.test.ts` imports the constant symbolically
(`boxIntervalsInDays[1]`) and loops to `maxBox`, so it adapts automatically; no test rewrite needed.
Then update `docs/PROPOSAL.md` or record the decision in `docs/DECISIONS.md`.
- Complexity: **Low**, but requires owner approval (behavioral change).

### GG-QA-003 - Stamp rule (Medium)
Safest approach: treat it as a product decision first. If the proposal rule is adopted:
- Extend the boss state to count correct answers and record which critical item IDs were answered
  correctly (the reducer already has `strikes` and `nodeIndex`; add a `correctItemIds` array).
- Pass a result object to `onPassed` and let `LessonPage` decide whether `awardStamps` applies.
- Keep `completeLesson` (lesson completion) separate from stamp award; maybe store a new
  `stampsAwarded` structure. This may need a `version: 2` progress schema + migration (currently
  `version: 1` only).
- Files: `src/features/lesson/boss.ts`, `BossFight.tsx`, `LessonPage.tsx`, `src/lib/passport.ts`,
  `src/lib/progress.ts`, tests.
- Risk: schema migration; touches many tests (`boss.test.ts`, `boss-fight.test.tsx`,
  `lesson-page.test.tsx`, `passport.test.ts`). Do not bundle with 008.
- Complexity: **Medium** (higher if a schema migration is required).

### GG-QA-004 - Stale PROGRESS header (Low)
Update the header lines only (`Phase`, `Last done`, `Next`) and keep the log intact. Docs-only.
- Complexity: **Low**.

### GG-QA-005 - Hash-router comment (Low)
Change the comment in `src/lib/hash-router.ts` from GitHub Pages to the current hosting (Netlify, hash
routing chosen for static hosts without rewrites). Behavior unchanged.
- Complexity: **Low**.

### GG-QA-006 - Audio files (Medium, owner-blocked)
The pipeline is already written: install Piper + a Dutch voice, choose and record the voice licence,
then run `npm run audio -- --model <voice.onnx>` (dry run first). Optionally extend
`scripts/validate-content.ts` to fail when referenced mp3s are missing (only after the files exist,
otherwise `npm run check` breaks immediately).
- Files: `public/audio/**` (new), `docs/DECISIONS.md` (licence), maybe the audio script.
- Complexity: **Medium** and outside the agent's control (owner task T14).

### GG-QA-007 - PWA icons (Low)
Create 192x192 and 512x512 PNGs (plus maskable) from the existing SVGs, add them to `public/`, extend
the manifest icon list in `vite.config.ts`. Keep the SVG entries.
- Complexity: **Low**.

### GG-QA-008 - Blocked storage (Low)
Safest approach:
- Add a helper in `src/lib/progress.ts`:
  `function safeStorage(): Storage | undefined { try { return window.localStorage } catch { return undefined } }`
- Change signatures to `storage?: Storage` and resolve `const store = storage ?? safeStorage()`; if
  undefined, return `defaultProgress()` / `false` (both already have those fallbacks inside).
- Optionally add a small error boundary component around `<CurrentPage />` in `src/App.tsx` (a ~20-line
  class component; no new dependency) to prevent any future render exception from blanking the app.
- Files: `src/lib/progress.ts`, `src/App.tsx`, plus a unit test (throwing getter) and the audit test.
- Risk: low; existing tests inject a mock storage, so keep the parameter.
- Complexity: **Low**.

### GG-QA-009 - "Show text" target (Low)
Reuse the existing button classes: `<button type="button" className="btn btn--outline" ...>` in
`ListenDrill.tsx`. It then inherits the 44px minimum and focus styles. No test copy changes.
- Complexity: **Low**.

### GG-QA-010 - Focus indicator (Low)
Safest approach: make the global focus style use `outline` (not only box-shadow), which card shadows
cannot override, and keep the accent ring:
`:where(a, button, input, [tabindex]):focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }`
Then remove the redundant `outline: none` in `.drill input:focus-visible` and
`.emergency-call__button:focus-visible` (or give them the same outline). Verify with the audit focus test.
- Complexity: **Low**.

### GG-QA-011 - Card accessible name (Low)
Give the link an explicit name, e.g. `aria-label={`${lesson.mission} ${phraseCount} phrases`}` in
`HomePage.tsx` (keeps the "Find what you need" substring the e2e test matches), or insert a space via
CSS/text. Prefer the aria-label.
- Complexity: **Low**.

### GG-QA-012 - Draft content notice (Low)
Show a small notice on Home/lesson/emergency when `items.some((item) => item.status === 'draft')`
instead of only in DEV. Keep it subtle and non-alarming. Remove it after T13. Product decision needed.
- Files: `src/components/PhraseCard.tsx` (badge condition), `EmergencyPage.tsx`, maybe `HomePage.tsx`.
- Complexity: **Low**.

### GG-QA-013 - iOS voices (Low-Medium)
In `AudioButton.tsx`, keep a voices list in state/ref, subscribe to `speechSynthesis.voiceschanged`
once, and only show "No Dutch voice" after voices are known to be loaded. Retry `getVoices()` on click.
- Risk: cannot be verified here; needs a real iPhone (manual test).
- Complexity: **Low-Medium** (small code, device verification required).

---

## 5. Existing reusable code and components (task 4)

| Area | Reusable asset |
|---|---|
| Progress | `loadProgress`, `saveProgress`, `defaultProgress`, `completeLesson`, `recordMistake`, `progressStorageKey`, `progressBackupKey`, `progressSchema` (`src/lib/progress.ts`) |
| Review | `scheduleItem`, `dueItems`, `reviewQueue`, `boxIntervalsInDays`, `maxBox` (`src/lib/review.ts`) |
| Passport | `lessonStampId`, `moduleStampId`, `earnedStampIds`, `awardStamps` (`src/lib/passport.ts`) |
| Content | `items`, `lessons`, `getLesson`, `getItems` (`src/lib/content.ts`); module titles in `src/lib/modules.ts` |
| Lesson UI | `PhraseCard`, `AudioButton`, `RecordButton`, `DrillCard`, `ListenDrill`, `TranslateDrill`, `OrderDrill`, `BossFight`, `bossReducer`/`createBossState`/`maxStrikes` |
| Helpers | `buildOptions`, `normalizeAnswer`, `shuffleTokens`, `splitWords` (`src/features/lesson/drills.ts`) |
| Icons | full SVG set in `src/components/icons.tsx` (incl. `PlayIcon`, `SlowIcon`, `MicIcon`, `StopIcon`, `CheckIcon`, `StarIcon`, `PhoneIcon`) |
| Design system | `.btn`, `.btn--primary/outline/record`, `.badge`, `.phrase-card`, `.drill-card`, `.boss*`, `.stamp*`, `.emergency*` and all tokens in `src/index.css` |

No new dependency is needed for any of the 13 findings. `axe-core` would be the only optional addition
(for automated accessibility checks) and needs owner approval.

---

## 6. Proposal vs implementation - decisions requiring owner approval (task 5)

| # | Topic | Proposal | Current implementation | Decision needed |
|---|---|---|---|---|
| D1 | Review queue in MVP | Included (`PROPOSAL.md:43`) | Placeholder page; engine only | Build now, or defer and hide the tab? If built: self-grade or drill-based? |
| D2 | Leitner intervals | 1, 2, 4, 8, 16 days (`PROPOSAL.md:34`) | 0, 1, 3, 7, 14 (`review.ts:6`) | Which set is canonical? If changed, record in DECISIONS.md |
| D3 | Stamp rule | 80% in boss + every critical item correct (`PROPOSAL.md:36`) | Stamp on boss pass (< 2 mistakes) | Adopt the proposal rule (schema migration) or keep the simpler rule and update the proposal? |
| D4 | Module 3 content | Mentions bonuskaart, bonnetje, tasje, studentenkorting (`PROPOSAL.md:21`) | 25 items incl. tasje, klantenkaart, bon, pinnen; no bonuskaart/bonnetje/studentenkorting strings | Add items (needs native review) or update the proposal? |
| D5 | Lesson length | 5-7 minute lessons (`PROPOSAL.md:13`) | No timer or in-lesson progress | Add progress/next-step UI? |
| D6 | Audio | Normal + slow audio in the lesson loop | Fallback voice only; no files, no voice licence | Owner does T14 (install voice, choose licence) |
| D7 | Draft content in production | Content reviewed before use (implicit) | Draft shown, dev-only warnings | Show a production notice until T13, or block release (`build:release` already fails on drafts)? |
| D8 | PWA install | PWA/offline (`PLAN.md` T40) | Offline works; SVG-only icons | Add PNG icons? |
| D9 | Emergency health phrases | "Health phrases need extra careful review" (`PROPOSAL.md:40`) | Module 3 has no health phrases; 112 + help phrases only | Accept for MVP or add health content? |

Already decided (no action): target user = students, Netherlands only, no backend, Netlify hosting
(recorded in `docs/DECISIONS.md` and `docs/ARCHITECTURE.md`).

---

## 7. Complexity summary (task 7)

| ID | Complexity | Owner decision first? |
|---|---|---|
| GG-QA-001 | Medium | Yes (D1) |
| GG-QA-002 | Low | Yes (D2) |
| GG-QA-003 | Medium | Yes (D3) |
| GG-QA-004 | Low | No |
| GG-QA-005 | Low | No |
| GG-QA-006 | Medium | Yes, owner task T14 |
| GG-QA-007 | Low | Yes (D8) |
| GG-QA-008 | Low | No |
| GG-QA-009 | Low | No |
| GG-QA-010 | Low | No |
| GG-QA-011 | Low | No |
| GG-QA-012 | Low | Yes (D7) |
| GG-QA-013 | Low-Medium | No, but needs a device |

Aggregate: 9 low-risk items, 3 medium items (001, 003, 006), 1 device-dependent item.

---

## 8. Recommended implementation sequence

1. **Quick wins (one small change set):** GG-QA-010, GG-QA-009, GG-QA-011, GG-QA-005.
   Run `npm run check` and `npm run test:e2e`.
2. **Robustness:** GG-QA-008 (safe storage + error boundary + unit test).
   Run `npm run check`.
3. **Owner decisions:** D1, D2, D3, D4, D7, D8. Record them in `docs/DECISIONS.md`.
4. **Review foundation:** GG-QA-002 (interval constant) then GG-QA-001 (review UI).
5. **Stamp rule:** GG-QA-003 only if D3 says yes; plan the progress schema migration with its own tests.
6. **Audio and content:** GG-QA-006 (owner T14), then GG-QA-012 notice, then GG-QA-013 on a real iPhone.
7. **PWA polish:** GG-QA-007.
8. **Docs:** GG-QA-004 last (and update PLAN/PROGRESS as tasks complete).
9. **Manual gates:** GATE 2/3 on a phone, native review T13, then GATE 4 newcomer testing.

Rationale: start with zero-risk CSS/JSX fixes, harden storage before adding state to it, decide product
behavior before building it, and keep owner-blocked work (voice, native review, device tests) out of the
critical path.

---

## 9. Regression surface - selectors and copy to keep stable

Changing visible copy breaks existing tests. Known dependencies:
- `tests/App.test.tsx`: heading "Gezellig Go", "Welcome!", nav link "Review", "Page not found", heading "Emergency".
- `tests/lesson-page.test.tsx`: list name "Phrases", 6 items for m3-l1, 6 "draft" badges, boss option names
  (English phrase text), "Lesson complete. Your stamp is in the passport."
- `tests/passport-page.test.tsx`: "N of 4 lessons completed.", labels ending in `: locked`/`: earned`,
  "Module 3: Supermarket Master: earned".
- `tests/emergency-page.test.tsx`: link "Call 112", list "Must-know phrases", specific Dutch sentences.
- `tests/audio-button.test.tsx`: button names `Play: Hallo` / `Slow` variants, exact fallback messages.
- `tests/record-button.test.tsx`: buttons "Record", "Stop", "Record again", label `Your recording of Hallo`.
- `tests/drills.test.tsx`: option texts, "Check", "Reset", "Correct!", "Not quite...".
- `tests/e2e/lesson.spec.ts`: "Welcome!", link /Find what you need/, boss option names, "You passed the boss!",
  "Lesson complete. Your stamp is in the passport.", "1 of 4 lessons completed.", nav "Passport"/"Emergency".
- `tests/audit.spec.ts` (Playwright): the "review page is only a placeholder" test must change
  when the review UI is built; the three defect tests must keep failing until the defects are fixed.

Recommended rule during implementation: change behavior and copy together with the matching tests, never
weaken an assertion, and keep the accessible names (`Play: <phrase>`, `Slow: <phrase>`, `Record`) stable.

---

## 10. Readiness checklist

- [x] All 13 findings verified against the current tree.
- [x] Dependencies mapped.
- [x] Reusable code identified.
- [x] Complexity estimated.
- [x] Git diff verified against the progress log.
- [ ] Owner decisions D1-D4, D7, D8 (section 6).
- [ ] Voice model + licence for GG-QA-006 (T14).
- [ ] Real phone for GG-QA-013 and GATES 2/3.

No source code, test, configuration or existing documentation was modified to produce this document.
