import { guestProfileId } from './progress'

/**
 * The active profile is non-sensitive UI state (never a token): "guest" or
 * "user:<id>". It selects which local progress key the app reads.
 */
export const profileStorageKey = 'gezellig.profile.v1'
/** First-visit choice: "guest" or "account". Absent means show the entry gate. */
export const entryStorageKey = 'gezellig.entry.v1'

export type EntryChoice = 'guest' | 'account'

export function userProfileId(userId: string): string {
  return `user:${userId}`
}

export function isUserProfileId(profileId: string): boolean {
  return profileId.startsWith('user:')
}

export function profileUserId(profileId: string): string | null {
  return isUserProfileId(profileId) ? profileId.slice('user:'.length) : null
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

export function getActiveProfileId(storage?: Storage): string {
  const store = storage ?? safeStorage()
  if (!store) return guestProfileId
  try {
    const raw = store.getItem(profileStorageKey)
    return raw !== null && isUserProfileId(raw) ? raw : guestProfileId
  } catch {
    return guestProfileId
  }
}

/** Guest is the default and is not persisted, keeping storage minimal. */
export function setActiveProfileId(
  profileId: string,
  storage?: Storage,
): void {
  const store = storage ?? safeStorage()
  if (!store) return
  try {
    if (profileId === guestProfileId || !isUserProfileId(profileId)) {
      store.removeItem(profileStorageKey)
    } else {
      store.setItem(profileStorageKey, profileId)
    }
  } catch {
    // Blocked storage only costs profile persistence, not the app.
  }
}

export function getEntryChoice(storage?: Storage): EntryChoice | null {
  const store = storage ?? safeStorage()
  if (!store) return null
  try {
    const raw = store.getItem(entryStorageKey)
    return raw === 'guest' || raw === 'account' ? raw : null
  } catch {
    return null
  }
}

export function setEntryChoice(choice: EntryChoice, storage?: Storage): void {
  const store = storage ?? safeStorage()
  if (!store) return
  try {
    store.setItem(entryStorageKey, choice)
  } catch {
    // Blocked storage just means the prompt can appear again.
  }
}

/**
 * First visit means: no signed-in profile and no earlier guest/account choice.
 */
export function needsEntryGate(storage?: Storage): boolean {
  return (
    getActiveProfileId(storage) === guestProfileId &&
    getEntryChoice(storage) === null
  )
}
