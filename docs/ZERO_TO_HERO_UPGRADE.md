# Gezellig Go — Zero-to-Hero LMS & UI Upgrade Plan

Role: Act as a senior LMS/UX designer and React/TypeScript engineer.
Goal: Transform Gezellig Go from a functional prototype into a warm, welcoming,
mobile-first "zero to hero" survival Dutch experience for absolute beginners
(newly arrived international students in the Netherlands).

Constraints (non-negotiable):
- Zero cost, no backend, no paid APIs, no user data leaving the device.
- Keep existing architecture (Vite, React 19, TypeScript strict, plain CSS, Zod,
  Vitest, Playwright).
- Do NOT weaken or delete existing tests. Keep accessible names used by tests
  intact (e.g., "Welcome!", "Find what you need", "Play: <phrase>", "Slow: <phrase>",
  "Record", "Lesson complete. Your stamp is in the passport.").
- Work ONE phase at a time. Run `npm run check` and update `docs/PROGRESS.md`
  after every phase. Do not commit or push.

## Phase 1: Real Free AI Dutch Audio (`public/audio/`)
Problem: No MP3 audio files exist yet; learners only hear browser speechSynthesis fallback.
Tasks:
1. Generate normal and slow (around -25% rate) Dutch `nl-NL` MP3 files for all 25
   Module 3 items in `src/content/` using free `edge-tts` (Python CLI) OR local Piper TTS
   (whichever installs cleanly in this environment).
2. Save files to the exact paths referenced by `audio` and `audioSlow` in the content JSON
   under `public/audio/`.
3. Record the chosen voice name, tool, and licence/attribution note in `docs/DECISIONS.md`
   and on the About page (`src/features/about/` or wherever About lives).
4. Update `scripts/validate-content.ts` (or add a check) to verify every referenced MP3 exists.
5. Verify in `npm run check` that Vite/PWA precaches the audio files and builds cleanly.

## Phase 2: Welcoming "Zero-to-Hero" Onboarding & Home Journey
Problem: Newcomers land on a flat list of lessons with no orientation or sense of journey.
Tasks:
1. Upgrade `HomePage.tsx` with a calm, visual **Starter Journey Path**:
   - Compact welcome hero: "Zero Dutch? Start here." + a single clear primary CTA button
     pointing to the next incomplete lesson (or Lesson 1 for new users).
   - A lightweight "How this works" 3-step micro-guide (Listen -> Say it aloud -> Survive
     the surprise reply) shown cleanly without cluttering small screens (360px).
   - Visual vertical progression path for lessons (connected step indicators: Locked/Next/Done,
     time estimate "~6 min", mission outcome, and earned stamp badge).
   - A small "Due for review" callout banner when items are due in `reviewQueue()`.
2. Keep existing card `aria-label`s and text substrings so all unit/e2e tests keep passing.

## Phase 3: Guided Lesson Flow & Micro-Interactions (Calm UI)
Problem: Every lesson renders Hook, Phrases, Drills, and Boss Fight as one long scroll,
which overwhelms a zero-knowledge beginner.
Tasks:
1. Add a clear, sticky or top **step progress bar** inside `LessonPage.tsx`:
   `1. Scene -> 2. Phrases -> 3. Practice -> 4. Boss Fight`.
2. Add guided, encouraging micro-copy at each stage transition (e.g., "Tap slow if it feels
   fast—there's no rush.", "Curveball alert: the cashier might say something unexpected.").
3. Add a compact **Dutch Sound Quick-Tip** collapsible drawer inside the Phrases step
   explaining the 5 key sounds (`g`, `ui`, `eu`, `ij/ei`, `oe`) with simple English hints.
4. Keep phrase cards clean and scannable at 360px: large Dutch text, clear English meaning,
   subtle register badge (`formal u` / `informal je`), pronunciation tip, and 44px+ buttons.
5. Polish the **Boss Fight** completion screen with a celebratory, low-clutter stamp reveal
   and a clear "Back to journey" / "Next lesson" button.
6. Respect `prefers-reduced-motion` for all transitions and micro-animations.

## Phase 4: Visual Polish & Mobile Usability Audit
Tasks:
1. Review spacing, typography hierarchy, contrast (WCAG AA), and bottom-nav clearance across
   360px, 390px, and desktop viewports in `src/index.css`.
2. Replace harsh developer-toned empty/error states across Review, Passport, and Emergency
   pages with friendly, actionable learner copy.
3. Run `npm run check` and `npm run test:e2e`. Verify no console errors, no horizontal overflow,
   and all touch targets are >= 44px.

## Phase 5: Expansion Roadmap Document (Data-Only Prep)
Tasks:
1. Create `docs/CURRICULUM_ZERO_TO_HERO.md` mapping the complete 7-module beginner arc
   (Icebreaker -> Numbers/Money -> Supermarket -> Getting Around -> Cafe -> Health/City Hall
   -> Side Job/Home), specifying for each module: learner outcome, 3-4 lesson titles,
   key unexpected boss-fight reply, and prerequisite module.
2. Do NOT add unreviewed content JSON for Modules 1, 2, 4-7 yet; keep the app buildable
   and focused on making Module 3 shine first.
