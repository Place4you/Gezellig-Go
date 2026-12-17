import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { defaultProgress, saveProgress } from '../src/lib/progress'

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
})

describe('PassportPage', () => {
  it('shows every stamp locked without progress', () => {
    window.location.hash = '#/passport'
    render(<App />)
    expect(screen.getByText('0 of 4 lessons completed.')).toBeInTheDocument()
    expect(screen.getAllByLabelText(/: locked$/)).toHaveLength(5)
  })

  it('shows lesson and module stamps once lessons are completed', () => {
    saveProgress({
      ...defaultProgress(),
      completedLessons: ['m3-l1', 'm3-l2', 'm3-l3', 'm3-l4'],
    })
    window.location.hash = '#/passport'
    render(<App />)
    expect(screen.getByText('4 of 4 lessons completed.')).toBeInTheDocument()
    expect(
      screen.getByLabelText('Module 3: Supermarket Master: earned'),
    ).toBeInTheDocument()
    expect(screen.getAllByLabelText(/: earned$/)).toHaveLength(5)
  })
})
