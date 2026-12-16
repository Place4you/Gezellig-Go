import { z } from 'zod'

export const progressStorageKey = 'gezellig-go-progress'
export const progressBackupKey = 'gezellig-go-progress-backup'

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

export type ItemProgress = z.infer<typeof itemProgressSchema>
export type Progress = z.infer<typeof progressSchema>

export function defaultProgress(): Progress {
  return {
    version: 1,
    completedLessons: [],
    items: {},
    mistakes: [],
    stamps: [],
  }
}

/**
 * Reads the single versioned key. Missing, corrupt, old-version or blocked
 * storage all fall back to a fresh progress; corrupt data is kept under a
 * backup key so nothing is silently destroyed.
 */
export function loadProgress(storage: Storage = window.localStorage): Progress {
  let raw: string | null
  try {
    raw = storage.getItem(progressStorageKey)
  } catch {
    return defaultProgress()
  }

  if (raw === null) return defaultProgress()

  const parsed = progressSchema.safeParse(safeJson(raw))
  if (parsed.success) return parsed.data

  try {
    storage.setItem(progressBackupKey, raw)
    storage.removeItem(progressStorageKey)
  } catch {
    // Storage is blocked; the fresh progress still works in memory.
  }
  return defaultProgress()
}

export function saveProgress(
  progress: Progress,
  storage: Storage = window.localStorage,
): boolean {
  try {
    storage.setItem(progressStorageKey, JSON.stringify(progress))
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
