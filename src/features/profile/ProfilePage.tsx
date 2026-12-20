import { useEffect, useState, type FormEvent } from 'react'
import { guestProfileId } from '../../lib/progress'
import { getActiveProfileId } from '../../lib/profile'
import {
  ApiError,
  getCurrentUser,
  httpSyncApi,
  isProgressDirty,
  loginAndHydrate,
  logoutAndFlush,
  signupAndHydrate,
  syncInBackground,
  type BackgroundSyncResult,
  type SessionUser,
} from '../../lib/sync'

type Status = 'checking' | 'guest' | 'authed' | 'unavailable' | 'offline'

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Email or password is incorrect.'
    if (error.status === 409)
      return 'That email cannot be used. Try logging in instead.'
    if (error.status === 429)
      return 'Too many attempts. Wait a minute and try again.'
    if (error.status === 503)
      return 'Sync is not available on this deployment. Your progress stays on this device.'
  }
  return 'You are offline or the server is unreachable. Your progress stays on this device.'
}

function syncMessage(result: BackgroundSyncResult): string {
  if (result === 'synced') return 'Progress synced.'
  if (result === 'offline')
    return 'You are offline. Progress is saved here and will sync later.'
  if (result === 'error')
    return 'Sync failed. Progress is saved here; try again later.'
  return 'Nothing to sync.'
}

export default function ProfilePage() {
  const [status, setStatus] = useState<Status>(() =>
    // Guests never touch the network: local mode is immediate and offline-safe.
    getActiveProfileId() === guestProfileId ? 'guest' : 'checking',
  )
  const [user, setUser] = useState<SessionUser | null>(() => getCurrentUser())
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [dirty, setDirty] = useState(() => isProgressDirty())

  useEffect(() => {
    if (getActiveProfileId() === guestProfileId) return
    let live = true
    async function check() {
      try {
        const session = await httpSyncApi.getSession()
        if (!live) return
        if (session) {
          setUser(session)
          setStatus('authed')
        } else {
          setStatus('guest')
        }
      } catch (err) {
        if (!live) return
        setStatus(
          err instanceof ApiError && err.status === 503
            ? 'unavailable'
            : 'offline',
        )
      }
    }
    void check()
    return () => {
      live = false
    }
  }, [])

  function refreshDirty() {
    setDirty(isProgressDirty())
  }

  async function submit(action: 'login' | 'signup') {
    if (busy) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const nextUser =
        action === 'login'
          ? await loginAndHydrate(email, password)
          : await signupAndHydrate(email, password)
      setUser(nextUser)
      setStatus('authed')
      setPassword('')
      setMessage(
        'Signed in. Progress syncs at milestones, or press Sync now.',
      )
      refreshDirty()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit('login')
  }

  async function handleLogout() {
    if (busy) return
    setBusy(true)
    setError(null)
    await logoutAndFlush()
    setUser(null)
    setStatus('guest')
    setDirty(false)
    setMessage('Logged out. Your progress is still saved on this device.')
    setBusy(false)
  }

  async function handleSync() {
    if (busy) return
    setBusy(true)
    setError(null)
    setMessage(null)
    const result = await syncInBackground()
    setMessage(syncMessage(result))
    refreshDirty()
    setBusy(false)
  }

  const badge =
    status === 'checking'
      ? 'Checking sync…'
      : status === 'unavailable'
        ? 'Local only · sync is not configured on this deployment'
        : status === 'offline'
          ? 'Offline · saved on this device'
          : user
            ? dirty
              ? 'Signed in · unsaved changes'
              : 'Signed in · synced'
            : 'Guest · progress saved on this device'

  return (
    <section className="profile">
      <h2>Profile</h2>
      <p className="sync-badge" role="status">
        {badge}
      </p>

      {user ? (
        <div className="profile-card">
          <p className="profile-card__email">{user.email}</p>
          <p>
            You can keep learning offline. Progress uploads when you are
            online, and the Emergency sheet never needs an account.
          </p>
          <div className="profile-card__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void handleSync()}
              disabled={busy}
            >
              Sync now
            </button>
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => void handleLogout()}
              disabled={busy}
            >
              Log out
            </button>
          </div>
          {dirty && (
            <p className="profile-note">
              There are unsaved changes. They flush on logout or when the page
              closes.
            </p>
          )}
        </div>
      ) : (
        <div className="profile-auth">
          <p>
            Accounts are optional. Without one everything works and stays in
            this browser.
          </p>
          <form className="profile-form" onSubmit={handleSubmit}>
            <label className="profile-form__field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="profile-form__field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <div className="profile-form__actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={busy}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => void submit('signup')}
                disabled={busy}
              >
                Create account
              </button>
            </div>
          </form>
          <p className="profile-note">
            A new password needs at least 8 characters. We never store your
            password itself, only a salted hash.
          </p>
        </div>
      )}

      {message && (
        <p className="profile-message" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="profile-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
