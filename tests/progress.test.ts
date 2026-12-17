import { describe, expect, it } from 'vitest'
import {
  completeLesson,
  defaultProgress,
  exportProgress,
  importProgress,
  loadProgress,
  progressBackupKey,
  progressStorageKey,
  recordMistake,
  saveProgress,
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
