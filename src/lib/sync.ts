import {
  guestProfileId,
  hasAnyProgress,
  loadProgress,
  loadProgressMeta,
  saveProgressMeta,
  writeProgress,
  type Progress,
} from './progress'
import {
  getActiveProfileId,
  isUserProfileId,
  setActiveProfileId,
  userProfileId,
} from './profile'

export type SessionUser = { id: string; email: string }
export type ProgressEnvelope = {
  progress: Progress | null
  updatedAt: string | null
}

export type SyncApi = {
  getSession(): Promise<SessionUser | null>
  signup(email: string, password: string): Promise<{ user: SessionUser }>
  login(email: string, password: string): Promise<{ user: SessionUser }>
  logout(): Promise<void>
  getProgress(): Promise<ProgressEnvelope>
  putProgress(progress: Progress): Promise<{ updatedAt: string }>
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(init.body ? { 'content-type': 'application/json' } : {}),
  }
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string>) },
  })
  if (!response.ok) {
    throw new ApiError(response.status, `Request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** Real API client: same-origin JSON, cookies only (no token in storage). */
export const httpSyncApi: SyncApi = {
  async getSession() {
    try {
      const body = await request<{ user: SessionUser }>('/auth/me')
      return body.user
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }
  },
  signup(email, password) {
    return request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  login(email, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  async logout() {
    await request('/auth/logout', { method: 'POST' })
  },
  getProgress() {
    return request<ProgressEnvelope>('/progress')
  },
  putProgress(progress) {
    return request<{ updatedAt: string }>('/progress', {
      method: 'PUT',
      body: JSON.stringify({ progress }),
    })
  },
}

// Session state lives in memory only; the cookie is the credential.
let currentUser: SessionUser | null = null

export function getCurrentUser(): SessionUser | null {
  return currentUser
}

function setCurrentUser(user: SessionUser | null): void {
  currentUser = user
}

function newerSide<T>(
  localValue: T,
  localUpdatedAt: string,
  serverValue: T,
  serverUpdatedAt: string,
): { newer: T; older: T; localIsNewer: boolean } {
  const localTime = Date.parse(localUpdatedAt) || 0
  const serverTime = Date.parse(serverUpdatedAt) || 0
  const localIsNewer = localTime > serverTime
  return {
    newer: localIsNewer ? localValue : serverValue,
    older: localIsNewer ? serverValue : localValue,
    localIsNewer,
  }
}

function union<T>(newer: T[], older: T[]): T[] {
  return [...new Set([...newer, ...older])]
}

/**
 * Merge rule: the side with the newer `updatedAt` wins for shared fields,
 * lessons/stamps/mistakes are unioned so nothing is lost, and the result is
 * uploaded when the server copy would otherwise miss data.
 */
export function mergeProgress(
  local: Progress,
  localUpdatedAt: string,
  server: Progress,
  serverUpdatedAt: string,
): { progress: Progress; uploadNeeded: boolean } {
  const { newer, older } = newerSide(
    local,
    localUpdatedAt,
    server,
    serverUpdatedAt,
  )
  const progress: Progress = {
    version: 1,
    completedLessons: union(newer.completedLessons, older.completedLessons),
    stamps: union(newer.stamps, older.stamps),
    mistakes: union(newer.mistakes, older.mistakes),
    items: { ...older.items, ...newer.items },
  }
  return {
    progress,
    uploadNeeded: JSON.stringify(progress) !== JSON.stringify(server),
  }
}

export function isProgressDirty(
  profileId: string = getActiveProfileId(),
): boolean {
  return loadProgressMeta(profileId).dirty
}

export function markProgressSynced(
  profileId: string,
  updatedAt: string,
): void {
  saveProgressMeta({ updatedAt, dirty: false }, profileId)
}

export type HydrationStatus =
  | 'guest'
  | 'synced'
  | 'offline'
  | 'unavailable'
  | 'error'

export type HydrationResult = {
  status: HydrationStatus
  user?: SessionUser
}

async function syncProgressForUser(
  user: SessionUser,
  api: SyncApi,
): Promise<HydrationResult> {
  const profileId = userProfileId(user.id)
  const server = await api.getProgress()
  const local = loadProgress(undefined, profileId)
  const meta = loadProgressMeta(profileId)

  if (!server.progress || !server.updatedAt) {
    if (hasAnyProgress(local)) {
      const saved = await api.putProgress(local)
      markProgressSynced(profileId, saved.updatedAt)
    }
    return { status: 'synced', user }
  }

  const merged = mergeProgress(
    local,
    meta.updatedAt,
    server.progress,
    server.updatedAt,
  )
  writeProgress(merged.progress, undefined, profileId)
  if (merged.uploadNeeded) {
    const saved = await api.putProgress(merged.progress)
    markProgressSynced(profileId, saved.updatedAt)
  } else {
    markProgressSynced(profileId, server.updatedAt)
  }
  return { status: 'synced', user }
}

/**
 * Restores a session after reload. Guest is untouched (no network at all).
 * A 401 sends the app back to guest while keeping the user:<id> cache.
 */
export async function hydrateProgress(
  api: SyncApi = httpSyncApi,
): Promise<HydrationResult> {
  const profileId = getActiveProfileId()
  if (!isUserProfileId(profileId)) return { status: 'guest' }

  let user: SessionUser | null
  try {
    user = await api.getSession()
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      setActiveProfileId(guestProfileId)
      setCurrentUser(null)
      return { status: 'guest' }
    }
    return {
      status:
        error instanceof ApiError && error.status === 503
          ? 'unavailable'
          : 'offline',
    }
  }

  if (!user) {
    setActiveProfileId(guestProfileId)
    setCurrentUser(null)
    return { status: 'guest' }
  }

  setCurrentUser(user)
  try {
    return await syncProgressForUser(user, api)
  } catch (error) {
    return {
      status:
        error instanceof ApiError && error.status === 503
          ? 'unavailable'
          : 'offline',
      user,
    }
  }
}

async function authenticate(
  api: SyncApi,
  authenticateUser: () => Promise<{ user: SessionUser }>,
): Promise<SessionUser> {
  const { user } = await authenticateUser()
  setCurrentUser(user)
  setActiveProfileId(userProfileId(user.id))
  await syncProgressForUser(user, api).catch(() => {
    // Offline is fine: the local cache is ready and stays dirty for later.
  })
  return user
}

export function loginAndHydrate(
  email: string,
  password: string,
  api: SyncApi = httpSyncApi,
): Promise<SessionUser> {
  return authenticate(api, () => api.login(email, password))
}

export function signupAndHydrate(
  email: string,
  password: string,
  api: SyncApi = httpSyncApi,
): Promise<SessionUser> {
  return authenticate(api, () => api.signup(email, password))
}

const logoutFlushTimeoutMs = 3000

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), ms)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * Logout order matters: flush unsynced progress first (short timeout), then
 * end the session, then clear UI state. The local user:<id> cache is kept.
 */
export async function logoutAndFlush(
  api: SyncApi = httpSyncApi,
  timeoutMs: number = logoutFlushTimeoutMs,
): Promise<void> {
  const profileId = getActiveProfileId()
  if (isUserProfileId(profileId) && isProgressDirty(profileId)) {
    try {
      const progress = loadProgress(undefined, profileId)
      const saved = await withTimeout(api.putProgress(progress), timeoutMs)
      markProgressSynced(profileId, saved.updatedAt)
    } catch {
      // Keep the dirty flag; the next sign-in retries the upload.
    }
  }
  try {
    await api.logout()
  } catch {
    // The cookie may already be gone; local state still resets.
  }
  setCurrentUser(null)
  setActiveProfileId(guestProfileId)
}

export type BackgroundSyncResult = 'synced' | 'skipped' | 'offline' | 'error'

/** Best-effort sync for milestones and the "Sync now" button. */
export async function syncInBackground(
  api: SyncApi = httpSyncApi,
): Promise<BackgroundSyncResult> {
  const profileId = getActiveProfileId()
  if (!currentUser || !isUserProfileId(profileId)) return 'skipped'
  if (!isProgressDirty(profileId)) return 'skipped'
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline'
  }
  try {
    const progress = loadProgress(undefined, profileId)
    const saved = await api.putProgress(progress)
    markProgressSynced(profileId, saved.updatedAt)
    return 'synced'
  } catch {
    // Stays dirty; retried by the next milestone, Sync now, or pagehide.
    return 'error'
  }
}

/**
 * Last-chance flush when the page hides. Never blocks navigation. The
 * server accepts POST for `navigator.sendBeacon` and PUT for keepalive fetch.
 */
export function flushProgressOnHide(): boolean {
  const profileId = getActiveProfileId()
  if (!currentUser || !isUserProfileId(profileId)) return false
  if (!isProgressDirty(profileId)) return false

  const progress = loadProgress(undefined, profileId)
  const body = JSON.stringify({ progress })

  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      return navigator.sendBeacon(
        '/api/progress',
        new Blob([body], { type: 'application/json' }),
      )
    }
  } catch {
    // Fall through to a keepalive fetch.
  }

  try {
    void fetch('/api/progress', {
      method: 'PUT',
      keepalive: true,
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body,
    })
    return true
  } catch {
    return false
  }
}
