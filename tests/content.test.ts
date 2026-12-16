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
  itemIds: ['m3-shop-1'],
  drills: [{ id: 'm3-l1-d1', type: 'listen', itemIds: ['m3-shop-1'] }],
  boss: {
    nodes: [{ id: 'm3-l1-b1', itemId: 'm3-shop-1' }],
    passRule: 'all nodes correct',
  },
} as const

function files(items: unknown, lessons?: unknown): ContentFile[] {
  const result: ContentFile[] = [
    { path: 'module-3/items.json', data: items },
  ]
  if (lessons !== undefined) {
    result.push({ path: 'module-3/lessons.json', data: lessons })
  }
  return result
}

describe('validateContent', () => {
  it('accepts valid items and lessons', () => {
    const result = validateContent(files([validItem], [validLesson]))
    expect(result.errors).toEqual([])
    expect(result.items.size).toBe(1)
    expect(result.lessons.size).toBe(1)
  })

  it('rejects an item with a missing field', () => {
    const missingNl: Record<string, unknown> = { ...validItem }
    delete missingNl.nl
    const result = validateContent(files([missingNl]))
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('nl')
  })

  it('rejects duplicate item ids', () => {
    const result = validateContent(files([validItem, validItem]))
    expect(result.errors).toEqual([
      'module-3/items.json: duplicate item id "m3-shop-1"',
    ])
  })

  it('rejects a lesson that links to a missing item', () => {
    const lesson = {
      ...validLesson,
      itemIds: ['m3-does-not-exist'],
    }
    const result = validateContent(files([validItem], [lesson]))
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
    const result = validateContent(files([validItem], [lesson]))
    expect(result.errors).toContain(
      'lesson "m3-l1", boss node "m3-l1-b1": references unknown item "m3-missing"',
    )
  })

  it('rejects unknown content files', () => {
    const result = validateContent([{ path: 'module-3/notes.json', data: [] }])
    expect(result.errors).toEqual([
      'module-3/notes.json: unknown content file (expected *items.json or *lessons.json)',
    ])
  })

  it('rejects drafts in release mode and accepts reviewed items', () => {
    const draft = validateContent(files([validItem]), { requireReviewed: true })
    expect(draft.errors).toHaveLength(1)
    expect(draft.errors[0]).toContain('still draft')

    const reviewed = validateContent(
      files([{ ...validItem, status: 'reviewed', reviewer: 'owner' }]),
      { requireReviewed: true },
    )
    expect(reviewed.errors).toEqual([])
  })

  it('requires a reviewer on reviewed items', () => {
    const result = validateContent(
      files([{ ...validItem, status: 'reviewed' }]),
    )
    expect(result.errors.some((error) => error.includes('reviewer'))).toBe(true)
  })
})
