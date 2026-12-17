import { describe, expect, it } from 'vitest'
import { defaultProgress } from '../src/lib/progress'
import {
  boxIntervalsInDays,
  dueItems,
  enrollItems,
  maxBox,
  reviewQueue,
  scheduleItem,
} from '../src/lib/review'

const now = new Date('2026-12-16T12:00:00.000Z')

describe('Leitner review', () => {
  it('moves a correct item up one box and schedules the next review', () => {
    const progress = scheduleItem(defaultProgress(), 'm3-waar-1', true, now)
    const item = progress.items['m3-waar-1']
    expect(item.box).toBe(1)
    expect(item.mistakes).toBe(0)
    expect(new Date(item.due).getTime()).toBe(
      now.getTime() + boxIntervalsInDays[1] * 24 * 60 * 60 * 1000,
    )
  })

  it('sends a wrong item to box 0 and into the mistake deck', () => {
    const progress = scheduleItem(defaultProgress(), 'm3-waar-1', false, now)
    expect(progress.items['m3-waar-1'].box).toBe(0)
    expect(progress.items['m3-waar-1'].mistakes).toBe(1)
    expect(progress.mistakes).toEqual(['m3-waar-1'])
  })

  it('removes an item from the mistake deck once it is correct', () => {
    let progress = scheduleItem(defaultProgress(), 'm3-waar-1', false, now)
    progress = scheduleItem(progress, 'm3-waar-1', true, now)
    expect(progress.mistakes).toEqual([])
  })

  it('caps the box at the highest interval', () => {
    let progress = defaultProgress()
    for (let i = 0; i < 10; i++) {
      progress = scheduleItem(progress, 'm3-waar-1', true, now)
    }
    expect(progress.items['m3-waar-1'].box).toBe(maxBox)
  })

  it('lists only due items, oldest due first', () => {
    let progress = defaultProgress()
    progress = scheduleItem(progress, 'a', true, now)
    progress = scheduleItem(
      progress,
      'b',
      false,
      new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
    )

    expect(dueItems(progress, now)).toEqual(['b'])

    const later = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 1)
    expect(dueItems(progress, later)).toEqual(['b', 'a'])
  })

  it('puts the mistake deck before due items without duplicates', () => {
    let progress = defaultProgress()
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
    progress = scheduleItem(progress, 'a', true, twoDaysAgo)
    progress = scheduleItem(progress, 'b', false, now)

    expect(reviewQueue(progress, now)).toEqual(['b', 'a'])
  })
})

describe('Review enrollment', () => {
  it('enrolls new items in box 0 due after one day', () => {
    const progress = enrollItems(defaultProgress(), ['a', 'b'], now)
    for (const id of ['a', 'b']) {
      expect(progress.items[id].box).toBe(0)
      expect(progress.items[id].mistakes).toBe(0)
      expect(new Date(progress.items[id].due).getTime()).toBe(
        now.getTime() + boxIntervalsInDays[0] * 24 * 60 * 60 * 1000,
      )
    }
  })

  it('keeps existing schedules and is idempotent', () => {
    const existing = {
      ...defaultProgress(),
      items: {
        a: { box: 3, due: '2030-01-01T00:00:00.000Z', mistakes: 4 },
      },
    }
    const enrolled = enrollItems(existing, ['a', 'b'], now)
    expect(enrolled.items['a']).toEqual(existing.items['a'])
    expect(enrolled.items['b'].box).toBe(0)
    expect(enrollItems(enrolled, ['a', 'b'], now)).toBe(enrolled)
  })
})
