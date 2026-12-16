import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'

afterEach(() => {
  cleanup()
})

describe('LessonPage', () => {
  it('shows the mission hook and one card per lesson item', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    expect(
      screen.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeInTheDocument()
    const phrases = within(screen.getByRole('list', { name: 'Phrases' }))
    expect(phrases.getAllByRole('listitem')).toHaveLength(6)
    expect(
      phrases.getByText('Excuseer, waar vind ik de melk?'),
    ).toBeInTheDocument()
  })

  it('shows a draft badge in development for draft items', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    expect(screen.getAllByText('draft')).toHaveLength(6)
  })

  it('shows the not-found state for an unknown lesson', () => {
    window.location.hash = '#/lesson/m3-nope'
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Lesson not found' }),
    ).toBeInTheDocument()
  })
})
