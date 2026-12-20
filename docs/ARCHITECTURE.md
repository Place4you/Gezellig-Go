# Architecture

## Stack (all free)
- Vite, React, TypeScript (strict), plain CSS with variables
- Zod to validate content JSON; Vitest and Testing Library; Playwright for one end-to-end flow
- vite-plugin-pwa for offline use
- Hosting: Netlify (https://gezelliggo.netlify.app) from the repo, built with `npm run build` and
  published from `dist` (see `netlify.toml`). Vite `base` is `/` because Netlify serves the site
  from the domain root; use hash routing, and build audio and PWA paths from the base.
- Optional accounts and progress sync: Netlify Functions plus Netlify Database (Postgres). The
  app is guest/local-first; sync exists only when the deployment sets the database and session
  environment variables. See "Optional accounts and sync".

## Audio
- Pre-generate files once on the developer's machine with Piper (piper1-gpl, GPL-3.0 tool).
  Do not bundle the engine in the app.
- Each voice has its own licence. Read its MODEL_CARD, record it in DECISIONS.md and credit it.
- Make a real slow version (slower synthesis), saved as a second file.
- Fallback: browser speechSynthesis with an nl-NL voice; voices vary by device, so show a
  message if none exists.
- Speaking: MediaRecorder record and playback, kept on the device. Must work if mic is denied.
  Recordings are never uploaded, with or without an account.
- Optional browser speech recognition (the 0-10 speech check): support varies and the browser
  vendor's speech service may process audio outside the device. The UI says so, and playback of
  the local recording never depends on recognition.

## Folders
content/modules/ (drop-in module JSON; authoring contract in content/INSTRUCTIONS.md)
src/{components,features/{lesson,review,passport,emergency,profile},lib,content}
public/audio/  scripts/  tests/  db/  netlify/functions/

## Content model
Module file (`content/modules/<module-id>.json`): id, number, title, theme, items[], lessons[].
The app imports every module file statically with `import.meta.glob`, so adding a module needs
no app code change and the PWA precaches it with the bundle (no runtime fetch).
Item: id, nl, en, register (formal|informal|neutral), critical, speaker (learner|local),
pronunciationTip, audio, audioSlow, status (draft|reviewed), reviewer
Lesson: id, moduleId (must equal the module id), mission, scene, itemIds, drills[], boss { nodes[], passRule }
Production builds must FAIL if a lesson uses a draft item. Dev builds show a "draft" badge.

## Saved progress
localStorage, namespaced per profile: `gezellig.progress.v1:guest` and
`gezellig.progress.v1:user:<id>` (the old `gezellig-go-progress` key is migrated once to guest).
Each save holds completed lessons, box and due date per item, mistakes, stamps. Handle missing,
corrupt or blocked storage. Offer export, import and reset.
Spaced review uses Leitner boxes with 1, 2, 4, 8 and 16 day intervals; the review page is
self-assessed (Again / Got it) and never marks a phrase as learned just because it was opened.

## Optional accounts and sync
- API (Netlify Function `netlify/functions/api.ts`, routed from `/api/*`):
  `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`,
  `GET /api/progress`, `PUT /api/progress` (a keepalive POST is accepted for the pagehide flush).
- Tables (`db/schema.sql`): `users`, `sessions`, `user_progress`. Progress is stored as JSONB per
  user; the server always derives `user_id` from the session, never from the body.
- Env: `NETLIFY_DATABASE_URL` (or `DATABASE_URL`) and `SESSION_SECRET`. When either is missing the
  API answers 503 and the app stays in local-only mode. There is no fallback secret.
- Client: guest mode is immediate. On login the app fetches the profile and progress, merges with
  the local `user:<id>` cache by newest `updatedAt` (then unions lessons, stamps and mistakes), and
  never overwrites newer local edits. A dirty flag is set on lesson completion, boss pass, stamp
  award and review scheduling; it flushes on milestones, "Sync now", logout and pagehide
  (sendBeacon or `fetch(..., { keepalive: true })`).
- Auth tokens live only in the HttpOnly cookie. localStorage holds only progress, a
  non-sensitive active-profile id, and the dirty/updatedAt metadata.
- Emergency 112 and offline lessons never depend on auth or network.
