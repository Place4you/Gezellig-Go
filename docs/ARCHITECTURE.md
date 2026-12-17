# Architecture

## Stack (all free)
- Vite, React, TypeScript (strict), plain CSS with variables
- Zod to validate content JSON; Vitest and Testing Library; Playwright for one end-to-end flow
- vite-plugin-pwa for offline use
- Hosting: Netlify (https://gezelliggo.netlify.app) from the repo, built with `npm run build` and
  published from `dist` (see `netlify.toml`). Vite `base` is `/` because Netlify serves the site
  from the domain root; use hash routing, and build audio and PWA paths from the base.

## Audio
- Pre-generate files once on the developer's machine with Piper (piper1-gpl, GPL-3.0 tool).
  Do not bundle the engine in the app.
- Each voice has its own licence. Read its MODEL_CARD, record it in DECISIONS.md and credit it.
- Make a real slow version (slower synthesis), saved as a second file.
- Fallback: browser speechSynthesis with an nl-NL voice; voices vary by device, so show a
  message if none exists.
- Speaking: MediaRecorder record and playback, kept on the device. Must work if mic is denied.
- No browser speech recognition in v1: support varies and audio may leave the device.

## Folders
src/{components,features/{lesson,review,passport,emergency},lib,content}
public/audio/  scripts/  tests/

## Content model
Item: id, nl, en, register (formal|informal|neutral), critical, speaker (learner|local),
pronunciationTip, audio, audioSlow, status (draft|reviewed), reviewer
Lesson: id, moduleId, mission, itemIds, drills[], boss { nodes[], passRule }
Production builds must FAIL if a lesson uses a draft item. Dev builds show a "draft" badge.

## Saved progress
localStorage, one versioned key: completed lessons, box and due date per item, mistakes, stamps.
Handle missing, corrupt or blocked storage. Offer export, import and reset.
Spaced review uses Leitner boxes with 1, 2, 4, 8 and 16 day intervals; the review page is
self-assessed (Again / Got it) and never marks a phrase as learned just because it was opened.
