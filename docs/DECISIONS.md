# Decisions
Format: date | decision | reason | alternatives
2026-12-16 | Netherlands only for v1 | Flanders differs in shops, transport, payment words | Both
2026-12-16 | MVP is Module 3 only | Test the idea before writing 7 modules | All modules
2026-12-16 | No backend or paid API | Zero cost and privacy | Hosted database, AI chat
2026-12-16 | Target user: students who understand English | Owner decision | Expats, general newcomers
2026-12-16 | Repo Place4you/Gezellig-Go, app name Gezellig Go, GitHub Pages | Free, public repo | Cloudflare Pages
2026-12-17 | Host on Netlify at the domain root, Vite `base` "/" | The site is deployed at https://gezelliggo.netlify.app; the GitHub Pages subpath base made the Netlify site blank (assets 404) | GitHub Pages subpath, Cloudflare Pages
2026-12-16 | Boss fight: 2 mistakes fail, all nodes must be answered | keeps the fight tense but retryable | fail on first mistake, unlimited retries
2026-12-17 | Spaced repetition intervals: 1, 2, 4, 8, 16 days | Owner decision; matches the proposal | 0/1/3/7/14
2026-12-17 | Passport stamp on a successful boss fight only | Owner decision; simple and predictable | 80% score + every critical item
2026-12-17 | Review is self-assessed (Again / Got it) with the existing Leitner engine | Complete review UI without a second engine | drill-based review, no review
2026-12-17 | Dutch audio voice: Microsoft Edge TTS nl-NL-ColetteNeural, generated with edge-tts 7.4.2 (Python client), normal and -25% slow | Free, no paid API, good Dutch voices; owner must still confirm redistribution terms | Piper with a local voice model
2026-12-17 | Lesson completion enrolls all its phrases in Review (box 0, due in 1 day) | Without enrollment finished lessons never reach the review queue | enroll on first drill answer
2026-12-20 | Optional Netlify Database progress sync is allowed for this practice app; guest/local-first stays the default | Owner request: accounts are optional, the app must keep working with zero login and offline, and the free DB credit pool is enough for light practice use. Watch the usage limit and back off when the pool is low | Accounts required, no sync at all
2026-12-20 | Auth design: scrypt password hashes with a per-user salt, server-stored sessions, signed `HttpOnly; Secure; SameSite=Lax` cookie | No third-party auth service and no token in localStorage/sessionStorage; a stolen local export never contains credentials | JWT in localStorage, hosted auth provider
2026-12-20 | Progress storage is namespaced per profile: `gezellig.progress.v1:guest` and `gezellig.progress.v1:user:<id>`, migrated once from `gezellig-go-progress` | One device can hold guest and account progress without mixing them, and old saves are not lost | Single shared key
2026-12-20 | Sync merge keeps the side with the newest `updatedAt`, then unions lessons, stamps and mistakes | A newer local edit must never be silently clobbered by an older server copy | Server always wins, client always wins
