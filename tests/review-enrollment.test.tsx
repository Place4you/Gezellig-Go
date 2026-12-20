import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { getItems, getLesson } from '../src/lib/content'
import {
  defaultProgress,
  loadProgress,
  saveProgress,
} from '../src/lib/progress'
import { boxIntervalsInDays } from '../src/lib/review'
import { openBoss } from './lesson-helpers'

const day = 24 * 60 * 60 * 1000
const lesson = getLesson('m3-l1')
if (!lesson) throw new Error('test data: m3-l1 is missing')
const bossNodes = lesson.boss.nodes
const lessonItems = getItems(lesson.itemIds)

function englishFor(itemId: string): string {
  const item = lessonItems.find((entry) => entry.id === itemId)
  if (!item) throw new Error(`test data: item ${itemId} is missing`)
  return item.en
}

function boss() {
  return within(screen.getByRole('region', { name: 'Boss fight' }))
}

function passBoss() {
  for (const node of bossNodes) {
    fireEvent.click(
      boss().getByRole('button', { name: englishFor(node.itemId) }),
    )
  }
}

function clickWrong(container: HTMLElement, correct: string) {
  const options = [...container.querySelectorAll('.boss__options button')]
  const wrong = options.find((button) => {
    const text =
      button.querySelector('span:last-of-type')?.textContent?.trim() ?? ''
    return text !== correct
  })
  if (!wrong) throw new Error('no wrong boss option available')
  fireEvent.click(wrong)
}

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
  window.location.hash = ''
  vi.useRealTimers()
})

describe('Review enrollment on lesson completion', () => {
  it('enrolls every phrase of the lesson after a successful boss fight', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()
    const before = Date.now()
    passBoss()
    const after = Date.now()

    const saved = loadProgress()
    expect(Object.keys(saved.items).sort()).toEqual(
      [...lesson.itemIds].sort(),
    )
    for (const itemId of lesson.itemIds) {
      expect(saved.items[itemId].box).toBe(0)
      expect(saved.items[itemId].mistakes).toBe(0)
      const due = new Date(saved.items[itemId].due).getTime()
      expect(due).toBeGreaterThanOrEqual(
        before + boxIntervalsInDays[0] * day,
      )
      expect(due).toBeLessThanOrEqual(after + boxIntervalsInDays[0] * day)
    }
  })

  it('does not enroll phrases when the boss fight fails', () => {
    window.location.hash = '#/lesson/m3-l1'
    const { container } = render(<App />)
    openBoss()
    const firstEnglish = englishFor(bossNodes[0].itemId)
    clickWrong(container, firstEnglish)
    clickWrong(container, firstEnglish)

    expect(screen.getByText('The boss won this time.')).toBeInTheDocument()
    expect(loadProgress().items).toEqual({})
  })

  it('does not enroll phrases when the boss fight is unfinished', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()
    fireEvent.click(
      boss().getByRole('button', {
        name: englishFor(bossNodes[0].itemId),
      }),
    )
    expect(
      screen.getByRole('progressbar', { name: 'Boss progress' }),
    ).toHaveAttribute('aria-valuenow', '1')
    expect(loadProgress().items).toEqual({})
  })

  it('does not reset schedules when the same lesson is completed again', () => {
    window.location.hash = '#/lesson/m3-l1'
    const first = render(<App />)
    openBoss()
    passBoss()

    const scheduled = {
      ...loadProgress(),
      items: {
        ...loadProgress().items,
        [lesson.itemIds[0]]: {
          box: 3,
          due: '2030-01-01T00:00:00.000Z',
          mistakes: 5,
        },
      },
    }
    saveProgress(scheduled)
    first.unmount()

    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()
    passBoss()

    const saved = loadProgress()
    expect(saved.items[lesson.itemIds[0]]).toEqual({
      box: 3,
      due: '2030-01-01T00:00:00.000Z',
      mistakes: 5,
    })
    expect(saved.items[lesson.itemIds[1]].box).toBe(0)
  })

  it('keeps previously scheduled phrases when a lesson is completed', () => {
    const preserved = {
      box: 2,
      due: '2030-02-02T00:00:00.000Z',
      mistakes: 3,
    }
    saveProgress({
      ...defaultProgress(),
      items: { [lesson.itemIds[1]]: preserved },
    })
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()
    passBoss()

    const saved = loadProgress()
    expect(saved.items[lesson.itemIds[1]]).toEqual(preserved)
    expect(saved.items[lesson.itemIds[0]].box).toBe(0)
  })

  it('shows newly enrolled phrases in Review once they are due', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-17T09:00:00.000Z'))
    window.location.hash = '#/lesson/m3-l1'
    const lessonView = render(<App />)
    openBoss()
    passBoss()
    lessonView.unmount()

    // Not due yet one hour later.
    vi.setSystemTime(new Date('2026-12-17T10:00:00.000Z'))
    window.location.hash = '#/review'
    const notYet = render(<App />)
    expect(screen.getByText('Nothing due for review.')).toBeInTheDocument()
    notYet.unmount()

    // One day later every enrolled phrase is due.
    vi.setSystemTime(new Date('2026-12-18T09:00:01.000Z'))
    render(<App />)
    expect(screen.getByText('6 phrases due')).toBeInTheDocument()
    expect(screen.getByText(lessonItems[0].nl)).toBeInTheDocument()
  })
})
