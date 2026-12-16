import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'

beforeEach(() => {
  window.localStorage.clear()
})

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

  it('renders the remaining lessons from data only', () => {
    for (const lessonId of ['m3-l2', 'm3-l3', 'm3-l4']) {
      window.location.hash = `#/lesson/${lessonId}`
      render(<App />)
      const phrases = within(screen.getByRole('list', { name: 'Phrases' }))
      expect(phrases.getAllByRole('listitem').length).toBeGreaterThan(0)
      cleanup()
    }
  })

  it('saves progress and a stamp when the boss is beaten', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)

    const boss = within(screen.getByRole('region', { name: 'Boss fight' }))
    fireEvent.click(
      boss.getByRole('button', { name: 'Excuse me, where can I find the milk?' }),
    )
    fireEvent.click(
      boss.getByRole('button', {
        name: 'The bread is at the bakery, on the left.',
      }),
    )

    expect(
      screen.getByText('Lesson complete. Your stamp is in the passport.'),
    ).toBeInTheDocument()
    const saved = JSON.parse(
      window.localStorage.getItem('gezellig-go-progress') ?? '{}',
    )
    expect(saved.completedLessons).toContain('m3-l1')
    expect(saved.stamps).toContain('lesson:m3-l1')
  })
})
