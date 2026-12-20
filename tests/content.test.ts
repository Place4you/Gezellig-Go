import { describe, expect, it } from 'vitest'
import { validateContent } from '../src/lib/content-validation'
import type { ContentFile } from '../src/lib/content-validation'

const validItem = {
  id: 'm3-shop-1',
  nl: 'Goedemiddag.',
  en: 'Good afternoon.',
  register: 'neutral',
  critical: false,
  speaker: 'local',
  pronunciationTip: 'Stress on MID.',
  audio: 'audio/m3/shop-1.mp3',
  audioSlow: 'audio/m3/shop-1-slow.mp3',
  status: 'draft',
} as const

const validLesson = {
  id: 'm3-l1',
  moduleId: 'module-3',
  mission: 'Ask where something is.',
  scene: 'You are in a shop and need help finding something.',
  itemIds: ['m3-shop-1'],
  drills: [{ id: 'm3-l1-d1', type: 'listen', itemIds: ['m3-shop-1'] }],
  boss: {
    nodes: [{ id: 'm3-l1-b1', itemId: 'm3-shop-1' }],
    passRule: 'all nodes correct',
  },
} as const

const validModule = {
  id: 'module-3',
  number: 3,
  title: 'Supermarket Master',
  theme: 'At the Supermarket',
  items: [validItem],
  lessons: [validLesson],
} as const

function files(data: unknown, path = 'content/modules/module-3.json'): ContentFile[] {
  return [{ path, data }]
}

describe('validateContent', () => {
  it('accepts a valid module file', () => {
    const result = validateContent(files(validModule))
    expect(result.errors).toEqual([])
    expect(result.modules.size).toBe(1)
    expect(result.items.size).toBe(1)
    expect(result.lessons.size).toBe(1)
  })

  it('rejects an item with a missing field', () => {
    const missingNl: Record<string, unknown> = { ...validItem }
    delete missingNl.nl
    const result = validateContent(
      files({ ...validModule, items: [missingNl] }),
    )
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('nl')
  })

  it('rejects duplicate module ids across files', () => {
    const result = validateContent([
      ...files(validModule, 'content/modules/module-3.json'),
      ...files(validModule, 'content/modules/module-3-copy.json'),
    ])
    expect(result.errors).toContain(
      'content/modules/module-3-copy.json: duplicate module id "module-3"',
    )
  })

  it('rejects duplicate item ids', () => {
    const result = validateContent(
      files({ ...validModule, items: [validItem, validItem] }),
    )
    expect(result.errors).toEqual([
      'content/modules/module-3.json: duplicate item id "m3-shop-1"',
    ])
  })

  it('rejects a lesson whose moduleId does not match its module', () => {
    const lesson = { ...validLesson, moduleId: 'module-4' }
    const result = validateContent(files({ ...validModule, lessons: [lesson] }))
    expect(result.errors).toContain(
      'lesson "m3-l1": moduleId "module-4" does not match module "module-3"',
    )
  })

  it('rejects a lesson that links to a missing item', () => {
    const lesson = {
      ...validLesson,
      itemIds: ['m3-does-not-exist'],
    }
    const result = validateContent(files({ ...validModule, lessons: [lesson] }))
    expect(result.errors).toContain(
      'lesson "m3-l1": itemIds references unknown item "m3-does-not-exist"',
    )
  })

  it('rejects a boss node that links to a missing item', () => {
    const lesson = {
      ...validLesson,
      boss: {
        ...validLesson.boss,
        nodes: [{ id: 'm3-l1-b1', itemId: 'm3-missing' }],
      },
    }
    const result = validateContent(files({ ...validModule, lessons: [lesson] }))
    expect(result.errors).toContain(
      'lesson "m3-l1", boss node "m3-l1-b1": references unknown item "m3-missing"',
    )
  })

  it('rejects a file that is not a module object', () => {
    const result = validateContent(files([]))
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('rejects drafts in release mode and accepts reviewed items', () => {
    const draft = validateContent(files(validModule), {
      requireReviewed: true,
    })
    expect(draft.errors).toHaveLength(1)
    expect(draft.errors[0]).toContain('still draft')

    const reviewed = validateContent(
      files({
        ...validModule,
        items: [{ ...validItem, status: 'reviewed', reviewer: 'owner' }],
      }),
      { requireReviewed: true },
    )
    expect(reviewed.errors).toEqual([])
  })

  it('requires a reviewer on reviewed items', () => {
    const result = validateContent(
      files({
        ...validModule,
        items: [{ ...validItem, status: 'reviewed' }],
      }),
    )
    expect(result.errors.some((error) => error.includes('reviewer'))).toBe(true)
  })
})
