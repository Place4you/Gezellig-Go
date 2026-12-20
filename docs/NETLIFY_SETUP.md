# Netlify setup: optional accounts and progress sync

The app works without any of this: guest progress lives in the browser, and
offline lessons plus the Emergency 112 sheet never need a server. Follow these
steps only if you want accounts and progress sync.

Environment variables used by the API:

| Variable | Purpose |
| --- | --- |
| `NETLIFY_DATABASE_URL` (or `DATABASE_URL`) | Postgres connection string. Netlify DB injects `NETLIFY_DATABASE_URL` automatically once the database is connected. |
| `SESSION_SECRET` | Signs the session cookie. Any long random string; never commit it. |

There is no fallback secret. If either variable is missing, `/api/*` answers
`503` and the Profile page says "Local only".

## 1. Connect the site to Netlify

1. Push the repo to GitHub and import it in Netlify (or link the existing
   `gezelliggo` site to the repo).
2. Keep the build settings from `netlify.toml`: build `npm run build`,
   publish `dist`, Node 22.

## 2. Provision the database

1. In the Netlify dashboard for the site, open the database section
   (Netlify DB, powered by Neon Postgres) and create/connect a database.
2. Netlify adds `NETLIFY_DATABASE_URL` to the site's environment.
3. Be aware of the free credit pool: it is fine for light practice use, but
   check usage in the dashboard and keep syncs at milestones rather than on
   every keystroke (the app already works that way).

## 3. Create the tables

`db/schema.sql` is idempotent, so it is safe to run again.

- Option A: open the Netlify DB query console and paste the contents of
  `db/schema.sql`.
- Option B: from your machine, with the connection string copied from the
  dashboard:

  ```powershell
  $env:DATABASE_URL = "postgres://..."
  psql $env:DATABASE_URL -f db/schema.sql
  ```

Expected tables: `users`, `sessions`, `user_progress`.

## 4. Set SESSION_SECRET

1. Generate a random value, for example:

   ```powershell
   [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
   ```

2. In Netlify: Site configuration -> Environment variables -> add
   `SESSION_SECRET` (all deploy contexts), then redeploy.

## 5. Confirm the API routing

`netlify.toml` already contains:

```toml
[functions]
  directory = "netlify/functions"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/api?splat=:splat"
  status = 200
  force = true
```

After a deploy, `netlify/functions/api.ts` should be listed as a deployed
function, and `/api/auth/me` should answer JSON (`401` when signed out) instead
of `404`.

## 6. Deploy and verify

1. Push to `main` (or trigger a deploy) and wait for the deploy to finish.
2. Open `https://<site>/api/auth/me`: expect `{"error":"Not signed in."}` with
   status `401`.
3. Open `#/profile` (also in the bottom navigation):
   - Create an account with a test email and a password of 8+ characters.
   - Finish a lesson, then press "Sync now"; the badge should say synced.
   - Log out: any unsaved progress is flushed first, the session ends, and the
     local copy stays on the device.
   - Log in again on another browser: progress should merge in.
4. Check the database: `select email from users;` and
   `select user_id, updated_at from user_progress;`.
5. Offline check: load the app once, go offline, and confirm lessons and the
   Emergency sheet still open (guest or signed in).

## Troubleshooting

- `503 Sync is not configured` -> `SESSION_SECRET` or the database URL is
  missing in the current deploy context.
- `401` everywhere after login -> cookies blocked, or the site is served over
  HTTP locally (the cookie is only `Secure` on HTTPS).
- Login works but progress does not merge -> check that the local
  `gezellig.progress.v1:user:<id>` key exists and look at the
  `gezellig.progress.v1:user:<id>:meta` timestamp.
