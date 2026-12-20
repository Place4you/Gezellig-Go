import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { openBoss, passCurrentPhrase, startLesson } from './lesson-helpers'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
})

describe('LessonPage', () => {
  it('shows one phrase card at a time and gates Next until it is passed', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    expect(
      screen.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Situation' }),
    ).toHaveTextContent('You are in a Dutch supermarket.')

    startLesson()
    expect(
      screen.getByRole('progressbar', { name: 'Phrase progress' }),
    ).toHaveAttribute('aria-valuenow', '1')
    const phrases = within(screen.getByRole('list', { name: 'Phrases' }))
    expect(phrases.getAllByRole('listitem')).toHaveLength(1)
    expect(
      phrases.getByText('Excuseer, waar vind ik de melk?'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    passCurrentPhrase()
    expect(screen.getByText('★ Self-check passed · +10 XP')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(
      screen.getByRole('progressbar', { name: 'Phrase progress' }),
    ).toHaveAttribute('aria-valuenow', '2')
    expect(
      phrases.queryByText('Excuseer, waar vind ik de melk?'),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(
      screen.getByRole('progressbar', { name: 'Phrase progress' }),
    ).toHaveAttribute('aria-valuenow', '1')
  })

  it('shows a draft badge in development for the visible draft card', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    startLesson()
    expect(screen.getAllByText('draft')).toHaveLength(1)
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
      startLesson()
      const phrases = within(screen.getByRole('list', { name: 'Phrases' }))
      expect(phrases.getAllByRole('listitem').length).toBeGreaterThan(0)
      cleanup()
    }
  })

  it('saves progress and a stamp when the boss is beaten', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()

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
      window.localStorage.getItem('gezellig.progress.v1:guest') ?? '{}',
    )
    expect(saved.completedLessons).toContain('m3-l1')
    expect(saved.stamps).toContain('lesson:m3-l1')
  })
})
