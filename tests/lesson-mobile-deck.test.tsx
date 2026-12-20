import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'

function setMobileViewport() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

function stepNav() {
  return within(screen.getByRole('navigation', { name: 'Lesson steps' }))
}

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = '#/lesson/m3-l1'
  setMobileViewport()
})

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(window, 'matchMedia')
})

describe('mobile stepped lesson deck', () => {
  it('shows one stage at a time and locks later stages', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Phrases' }),
    ).not.toBeInTheDocument()
    expect(stepNav().getByRole('button', { name: 'Phrases' })).toBeDisabled()
    expect(stepNav().getByRole('button', { name: 'Practice' })).toBeDisabled()
    expect(stepNav().getByRole('button', { name: 'Boss Fight' })).toBeDisabled()
    expect(screen.getByText('Step 1 of 4 · Scene')).toBeInTheDocument()
  })

  it('unlocks Phrases after starting and Practice only after the last card', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Start phrases' }))

    expect(screen.getByRole('heading', { name: 'Phrases' })).toBeInTheDocument()
    expect(stepNav().getByRole('button', { name: 'Phrases' })).toHaveAttribute(
      'aria-current',
      'step',
    )
    expect(stepNav().getByRole('button', { name: 'Practice' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next stage' })).toBeDisabled()
    // No "Card X of N" text: the progress bar carries the state.
    expect(screen.queryByText(/Card \d+ of \d+/)).not.toBeInTheDocument()

    for (let index = 0; index < 5; index++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    }
    expect(
      screen.getByRole('progressbar', { name: 'Phrase progress' }),
    ).toHaveAttribute('aria-valuenow', '6')
    expect(screen.getByRole('button', { name: 'Next stage' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Next stage' }))
    expect(screen.getByRole('heading', { name: 'Practice' })).toBeInTheDocument()
    expect(screen.getByText('Step 3 of 4 · Practice')).toBeInTheDocument()

    // Completed stages stay re-visitable.
    fireEvent.click(stepNav().getByRole('button', { name: 'Phrases' }))
    expect(screen.getByRole('heading', { name: 'Phrases' })).toBeInTheDocument()
  })

  it('steps phrase cards with a horizontal swipe', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Start phrases' }))
    const deck = document.querySelector('.phrase-deck')
    if (!deck) throw new Error('deck missing')
    const progress = screen.getByRole('progressbar', {
      name: 'Phrase progress',
    })

    fireEvent.touchStart(deck, { touches: [{ clientX: 220 }] })
    fireEvent.touchEnd(deck, { changedTouches: [{ clientX: 120 }] })
    expect(progress).toHaveAttribute('aria-valuenow', '2')

    fireEvent.touchStart(deck, { touches: [{ clientX: 120 }] })
    fireEvent.touchEnd(deck, { changedTouches: [{ clientX: 220 }] })
    expect(progress).toHaveAttribute('aria-valuenow', '1')
  })
})
