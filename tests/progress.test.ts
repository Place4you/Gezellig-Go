import { describe, expect, it } from 'vitest'
import {
  completeLesson,
  defaultProgress,
  exportProgress,
  importProgress,
  legacyProgressStorageKey,
  loadProgress,
  loadProgressMeta,
  progressBackupKey,
  progressMetaKeyFor,
  progressStorageKey,
  recordMistake,
  saveProgress,
  saveProgressMeta,
} from '../src/lib/progress'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()

  get length() {
    return this.data.size
  }

  clear() {
    this.data.clear()
  }

  getItem(key: string) {
    return this.data.get(key) ?? null
  }

  key(index: number) {
    return [...this.data.keys()][index] ?? null
  }

  removeItem(key: string) {
    this.data.delete(key)
  }

  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

describe('progress storage', () => {
  it('returns fresh progress when nothing is saved', () => {
    expect(loadProgress(new MemoryStorage())).toEqual(defaultProgress())
  })

  it('round-trips through save and load', () => {
    const storage = new MemoryStorage()
    const progress = completeLesson(defaultProgress(), 'm3-l1')
    expect(saveProgress(progress, storage)).toBe(true)
    expect(loadProgress(storage)).toEqual(progress)
  })

  it('backs up corrupt JSON and starts fresh', () => {
    const storage = new MemoryStorage()
    storage.setItem(progressStorageKey, '{ not json')
    expect(loadProgress(storage)).toEqual(defaultProgress())
    expect(storage.getItem(progressBackupKey)).toBe('{ not json')
    expect(storage.getItem(progressStorageKey)).toBeNull()
  })

  it('treats an unknown version as corrupt and starts fresh', () => {
    const storage = new MemoryStorage()
    storage.setItem(progressStorageKey, JSON.stringify({ version: 2 }))
    expect(loadProgress(storage)).toEqual(defaultProgress())
    expect(storage.getItem(progressBackupKey)).not.toBeNull()
  })

  it('survives blocked storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage

    expect(loadProgress(blocked)).toEqual(defaultProgress())
    expect(saveProgress(defaultProgress(), blocked)).toBe(false)
  })

  it('survives a throwing localStorage getter', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
    try {
      expect(loadProgress()).toEqual(defaultProgress())
      expect(saveProgress(defaultProgress())).toBe(false)
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original)
    }
  })

  it('exports and imports progress', () => {
    const progress = recordMistake(completeLesson(defaultProgress(), 'm3-l1'), 'm3-waar-1')
    const imported = importProgress(exportProgress(progress))
    expect(imported).toEqual({ progress })
  })

  it('rejects invalid imports', () => {
    expect(importProgress('nope')).toEqual({
      error: 'This file is not valid JSON.',
    })
    expect(importProgress('{"version":2}')).toEqual({
      error: 'This file is not a valid progress export.',
    })
  })

  it('keeps lessons and mistakes unique', () => {
    let progress = completeLesson(defaultProgress(), 'm3-l1')
    progress = completeLesson(progress, 'm3-l1')
    progress = recordMistake(progress, 'm3-waar-1')
    progress = recordMistake(progress, 'm3-waar-1')
    expect(progress.completedLessons).toEqual(['m3-l1'])
    expect(progress.mistakes).toEqual(['m3-waar-1'])
  })
})

describe('profile namespacing', () => {
  it('keeps guest and signed-in progress apart', () => {
    const storage = new MemoryStorage()
    saveProgress(
      { ...defaultProgress(), completedLessons: ['guest-lesson'] },
      storage,
      'guest',
    )
    saveProgress(
      { ...defaultProgress(), completedLessons: ['user-lesson'] },
      storage,
      'user:u1',
    )
    expect(loadProgress(storage, 'guest').completedLessons).toEqual([
      'guest-lesson',
    ])
    expect(loadProgress(storage, 'user:u1').completedLessons).toEqual([
      'user-lesson',
    ])
    // Only signed-in profiles carry sync metadata.
    expect(storage.getItem(progressMetaKeyFor('user:u1'))).not.toBeNull()
    expect(storage.getItem(progressMetaKeyFor('guest'))).toBeNull()
  })

  it('migrates the legacy key into guest exactly once', () => {
    const storage = new MemoryStorage()
    const progress = completeLesson(defaultProgress(), 'm3-l1')
    storage.setItem(legacyProgressStorageKey, JSON.stringify(progress))

    expect(loadProgress(storage)).toEqual(progress)
    expect(storage.getItem(legacyProgressStorageKey)).toBeNull()
    expect(storage.getItem(progressStorageKey)).toBe(JSON.stringify(progress))
  })

  it('backs up corrupt legacy data instead of losing it', () => {
    const storage = new MemoryStorage()
    storage.setItem(legacyProgressStorageKey, '{nope')

    expect(loadProgress(storage)).toEqual(defaultProgress())
    expect(storage.getItem(progressBackupKey)).toBe('{nope')
    expect(storage.getItem(legacyProgressStorageKey)).toBeNull()
  })

  it('validates sync metadata with Zod', () => {
    const storage = new MemoryStorage()
    expect(loadProgressMeta('user:u1', storage)).toEqual({
      updatedAt: new Date(0).toISOString(),
      dirty: false,
    })

    saveProgressMeta(
      { updatedAt: new Date().toISOString(), dirty: true },
      'user:u1',
      storage,
    )
    expect(loadProgressMeta('user:u1', storage).dirty).toBe(true)

    storage.setItem(
      progressMetaKeyFor('user:u1'),
      JSON.stringify({ updatedAt: 'not-a-date', dirty: 'yes' }),
    )
    expect(loadProgressMeta('user:u1', storage)).toEqual({
      updatedAt: new Date(0).toISOString(),
      dirty: false,
    })
  })
})
