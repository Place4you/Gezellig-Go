import { z } from 'zod'

export const guestProfileId = 'guest'
export const progressKeyPrefix = 'gezellig.progress.v1'
/** Old single-key storage, migrated once into the guest profile. */
export const legacyProgressStorageKey = 'gezellig-go-progress'
export const legacyProgressBackupKey = 'gezellig-go-progress-backup'

export function progressStorageKeyFor(profileId: string): string {
  return `${progressKeyPrefix}:${profileId}`
}

export function progressBackupKeyFor(profileId: string): string {
  return `${progressStorageKeyFor(profileId)}-backup`
}

export function progressMetaKeyFor(profileId: string): string {
  return `${progressStorageKeyFor(profileId)}:meta`
}

/** Guest keys, kept as named exports for older callers and tests. */
export const progressStorageKey = progressStorageKeyFor(guestProfileId)
export const progressBackupKey = progressBackupKeyFor(guestProfileId)

export const itemProgressSchema = z.strictObject({
  box: z.number().int().min(0).max(4),
  due: z.iso.datetime(),
  mistakes: z.number().int().min(0),
})

export const progressSchema = z.strictObject({
  version: z.literal(1),
  completedLessons: z.array(z.string()),
  items: z.record(z.string(), itemProgressSchema),
  mistakes: z.array(z.string()),
  stamps: z.array(z.string()),
})

/** Non-sensitive sync metadata, stored next to a signed-in profile's progress. */
export const progressMetaSchema = z.strictObject({
  updatedAt: z.iso.datetime(),
  dirty: z.boolean(),
})

export type ItemProgress = z.infer<typeof itemProgressSchema>
export type Progress = z.infer<typeof progressSchema>
export type ProgressMeta = z.infer<typeof progressMetaSchema>

export function defaultProgress(): Progress {
  return {
    version: 1,
    completedLessons: [],
    items: {},
    mistakes: [],
    stamps: [],
  }
}

export function defaultProgressMeta(): ProgressMeta {
  return { updatedAt: new Date(0).toISOString(), dirty: false }
}

export function hasAnyProgress(progress: Progress): boolean {
  return (
    progress.completedLessons.length > 0 ||
    progress.stamps.length > 0 ||
    progress.mistakes.length > 0 ||
    Object.keys(progress.items).length > 0
  )
}

/** localStorage can be missing or throw (privacy mode, blocked cookies, iframe). */
function safeStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

/**
 * Reads one profile's versioned key. Missing, corrupt, old-version or blocked
 * storage all fall back to a fresh progress; corrupt data is kept under a
 * per-profile backup key so nothing is silently destroyed.
 *
 * The old single key is migrated once into the guest profile only: guest data
 * is never copied into an account automatically.
 */
export function loadProgress(
  storage?: Storage,
  profileId: string = guestProfileId,
): Progress {
  const store = storage ?? safeStorage()
  if (!store) return defaultProgress()

  const key = progressStorageKeyFor(profileId)
  let raw: string | null
  try {
    raw = store.getItem(key)
  } catch {
    return defaultProgress()
  }

  if (raw === null) {
    if (profileId !== guestProfileId) return defaultProgress()
    return migrateLegacyProgress(store)
  }

  const parsed = progressSchema.safeParse(safeJson(raw))
  if (parsed.success) return parsed.data

  try {
    store.setItem(progressBackupKeyFor(profileId), raw)
    store.removeItem(key)
  } catch {
    // Storage is blocked; the fresh progress still works in memory.
  }
  return defaultProgress()
}

function migrateLegacyProgress(store: Storage): Progress {
  let raw: string | null
  try {
    raw = store.getItem(legacyProgressStorageKey)
  } catch {
    return defaultProgress()
  }
  if (raw === null) return defaultProgress()

  const parsed = progressSchema.safeParse(safeJson(raw))
  if (parsed.success) {
    try {
      store.setItem(
        progressStorageKeyFor(guestProfileId),
        JSON.stringify(parsed.data),
      )
      store.removeItem(legacyProgressStorageKey)
    } catch {
      // Keep the legacy copy if the new key cannot be written.
      return parsed.data
    }
    return parsed.data
  }

  try {
    store.setItem(progressBackupKeyFor(guestProfileId), raw)
    store.removeItem(legacyProgressStorageKey)
  } catch {
    // Nothing else can be done with blocked storage.
  }
  return defaultProgress()
}

/**
 * Writes a profile's progress without touching the sync metadata. Used when
 * applying server data, which must not mark the profile dirty again.
 */
export function writeProgress(
  progress: Progress,
  storage?: Storage,
  profileId: string = guestProfileId,
): boolean {
  const store = storage ?? safeStorage()
  if (!store) return false
  try {
    store.setItem(progressStorageKeyFor(profileId), JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

/**
 * Saves local progress. For a signed-in profile this also marks the profile
 * dirty and refreshes `updatedAt`, so a newer local edit is never clobbered
 * by an older server copy.
 */
export function saveProgress(
  progress: Progress,
  storage?: Storage,
  profileId: string = guestProfileId,
): boolean {
  if (!writeProgress(progress, storage, profileId)) return false
  if (profileId !== guestProfileId) {
    saveProgressMeta(
      { updatedAt: new Date().toISOString(), dirty: true },
      profileId,
      storage,
    )
  }
  return true
}

export function loadProgressMeta(
  profileId: string = guestProfileId,
  storage?: Storage,
): ProgressMeta {
  const store = storage ?? safeStorage()
  if (!store) return defaultProgressMeta()
  try {
    const raw = store.getItem(progressMetaKeyFor(profileId))
    if (raw === null) return defaultProgressMeta()
    const parsed = progressMetaSchema.safeParse(safeJson(raw))
    return parsed.success ? parsed.data : defaultProgressMeta()
  } catch {
    return defaultProgressMeta()
  }
}

export function saveProgressMeta(
  meta: ProgressMeta,
  profileId: string = guestProfileId,
  storage?: Storage,
): boolean {
  const store = storage ?? safeStorage()
  if (!store) return false
  try {
    store.setItem(progressMetaKeyFor(profileId), JSON.stringify(meta))
    return true
  } catch {
    return false
  }
}

export function exportProgress(progress: Progress): string {
  return JSON.stringify(progress, null, 2)
}

export function importProgress(
  text: string,
): { progress: Progress } | { error: string } {
  const data = safeJson(text)
  if (data === undefined) return { error: 'This file is not valid JSON.' }

  const parsed = progressSchema.safeParse(data)
  if (!parsed.success) {
    return { error: 'This file is not a valid progress export.' }
  }
  return { progress: parsed.data }
}

export function completeLesson(progress: Progress, lessonId: string): Progress {
  if (progress.completedLessons.includes(lessonId)) return progress
  return {
    ...progress,
    completedLessons: [...progress.completedLessons, lessonId],
  }
}

export function recordMistake(progress: Progress, itemId: string): Progress {
  if (progress.mistakes.includes(itemId)) return progress
  return { ...progress, mistakes: [...progress.mistakes, itemId] }
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}
