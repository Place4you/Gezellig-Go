import { describe, expect, it } from 'vitest'
import type { Lesson } from '../src/content/schema'
import {
  awardStamps,
  earnedStampIds,
  lessonStampId,
  moduleStampId,
} from '../src/lib/passport'
import { defaultProgress } from '../src/lib/progress'

const lesson = (id: string, moduleId = 'module-3'): Lesson => ({
  id,
  moduleId,
  mission: 'mission',
  scene: 'scene',
  itemIds: ['x'],
  drills: [{ id: 'd', type: 'listen', itemIds: ['x'] }],
  boss: { nodes: [{ id: 'n', itemId: 'x' }], passRule: 'rule' },
})

const lessons = [lesson('m3-l1'), lesson('m3-l2'), lesson('m4-l1', 'module-4')]

describe('passport stamp rule', () => {
  it('earns a stamp per completed lesson', () => {
    const progress = { ...defaultProgress(), completedLessons: ['m3-l1'] }
    expect(earnedStampIds(progress, lessons)).toEqual([
      lessonStampId('m3-l1'),
    ])
  })

  it('earns a module stamp only when all its lessons are completed', () => {
    const partial = { ...defaultProgress(), completedLessons: ['m3-l1'] }
    expect(earnedStampIds(partial, lessons)).not.toContain(
      moduleStampId('module-3'),
    )

    const full = { ...defaultProgress(), completedLessons: ['m3-l1', 'm3-l2'] }
    expect(earnedStampIds(full, lessons)).toContain(moduleStampId('module-3'))
  })

  it('awards stamps without duplicates and is idempotent', () => {
    const progress = { ...defaultProgress(), completedLessons: ['m3-l1'] }
    const once = awardStamps(progress, lessons)
    expect(once.stamps).toEqual([lessonStampId('m3-l1')])
    expect(awardStamps(once, lessons)).toBe(once)
  })
})
