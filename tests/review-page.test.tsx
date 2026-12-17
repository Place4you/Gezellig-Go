import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ReviewPage from '../src/features/review/ReviewPage'
import {
  defaultProgress,
  loadProgress,
  saveProgress,
} from '../src/lib/progress'
import { boxIntervalsInDays } from '../src/lib/review'

const day = 24 * 60 * 60 * 1000

function seedDue(ids: string[]) {
  const items: Record<string, { box: number; due: string; mistakes: number }> =
    {}
  for (const id of ids) {
    items[id] = { box: 0, due: new Date(Date.now() - day).toISOString(), mistakes: 0 }
  }
  saveProgress({ ...defaultProgress(), items })
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
})

describe('ReviewPage', () => {
  it('shows an empty state when nothing is due', () => {
    render(<ReviewPage />)
    expect(screen.getByText('Nothing due for review.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse lessons' })).toHaveAttribute(
      'href',
      '#/',
    )
  })

  it('shows the due count and reveals the meaning on demand', () => {
    seedDue(['m3-waar-1'])
    render(<ReviewPage />)
    expect(screen.getByText('1 phrase due')).toBeInTheDocument()
    expect(
      screen.getByText('Excuseer, waar vind ik de melk?'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Excuse me, where can I find the milk?'),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Play: Excuseer, waar vind ik de melk?' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
    expect(
      screen.getByText('Excuse me, where can I find the milk?'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Again' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Got it' })).toBeInTheDocument()
  })

  it('Got it moves the phrase up a box and persists the due date', () => {
    seedDue(['m3-waar-1'])
    render(<ReviewPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
    const before = Date.now()
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))

    expect(screen.getByText('Review session complete.')).toBeInTheDocument()
    expect(screen.getByText('1 got it · 0 again')).toBeInTheDocument()

    const saved = loadProgress()
    expect(saved.items['m3-waar-1'].box).toBe(1)
    const due = new Date(saved.items['m3-waar-1'].due).getTime()
    expect(due).toBeGreaterThanOrEqual(
      before + boxIntervalsInDays[1] * day,
    )
    expect(due).toBeLessThanOrEqual(Date.now() + boxIntervalsInDays[1] * day)
  })

  it('Again sends the phrase back to box 0, records a mistake and persists', () => {
    seedDue(['m3-waar-1'])
    render(<ReviewPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
    fireEvent.click(screen.getByRole('button', { name: 'Again' }))

    const saved = loadProgress()
    expect(saved.items['m3-waar-1'].box).toBe(0)
    expect(saved.items['m3-waar-1'].mistakes).toBe(1)
    expect(saved.mistakes).toEqual(['m3-waar-1'])
    expect(screen.getByText('0 got it · 1 again')).toBeInTheDocument()
  })

  it('runs a full session of two phrases', () => {
    seedDue(['m3-waar-1', 'm3-waar-2'])
    render(<ReviewPage />)
    expect(screen.getByText('2 phrases due')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 of 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
    fireEvent.click(screen.getByRole('button', { name: 'Again' }))

    expect(screen.getByText('Phrase 2 of 2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))

    expect(screen.getByText('Review session complete.')).toBeInTheDocument()
    expect(screen.getByText('1 got it · 1 again')).toBeInTheDocument()
  })

  it('ignores ids that are not in the content', () => {
    seedDue(['does-not-exist'])
    render(<ReviewPage />)
    expect(screen.getByText('Nothing due for review.')).toBeInTheDocument()
  })

  it('keeps the session usable when saving fails', () => {
    seedDue(['m3-waar-1'])
    const spy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota exceeded')
      })
    try {
      render(<ReviewPage />)
      fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
      fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
      expect(
        screen.getByText('Could not save your progress on this device.'),
      ).toBeInTheDocument()
      expect(screen.getByText('Review session complete.')).toBeInTheDocument()
    } finally {
      spy.mockRestore()
    }
  })

  it('does not show reviewed phrases again after a refresh', () => {
    seedDue(['m3-waar-1'])
    const first = render(<ReviewPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Show meaning' }))
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    first.unmount()

    render(<ReviewPage />)
    expect(screen.getByText('Nothing due for review.')).toBeInTheDocument()
  })
})
