# Quality checks
Code: `npm run check` passes; no `any` without reason; no skipped tests; no secrets.
Scope: diff matches one task; new dependencies approved and free.
UX: works at 360px width; touch targets at least 44px; loading, empty and error states.
Content: status correct; register consistent; English meaning accurate; audio matches text.
Privacy: user data leaves the device only through optional, authenticated progress sync over HTTPS; voice recordings are never uploaded; Emergency 112 works offline and without login.
Auth: no hardcoded secrets; tokens only in HttpOnly cookies; parameterized SQL only.
Docs: PROGRESS.md updated; decisions recorded.
