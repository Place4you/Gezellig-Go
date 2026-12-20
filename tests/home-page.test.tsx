import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { entryStorageKey, setEntryChoice } from '../src/lib/profile'
import { defaultProgress, saveProgress } from '../src/lib/progress'

const day = 24 * 60 * 60 * 1000

beforeEach(() => {
  window.localStorage.clear()
  setEntryChoice('guest')
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
})

describe('HomePage journey', () => {
  it('shows the first-visit entry gate with guest, account and emergency paths', () => {
    window.localStorage.removeItem(entryStorageKey)
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: 'Survival Dutch, one mission at a time.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Sign in / Sign up' }),
    ).toHaveAttribute('href', '#/profile')
    expect(
      screen.getByRole('link', { name: 'Emergency (112)' }),
    ).toHaveAttribute('href', '#/emergency')

    fireEvent.click(screen.getByRole('button', { name: 'Continue as guest' }))
    expect(screen.getByRole('heading', { name: 'Welcome!' })).toBeInTheDocument()
    expect(window.localStorage.getItem(entryStorageKey)).toBe('guest')
  })
  it('starts a new learner at lesson 1', () => {
    render(<App />)
    expect(screen.getByRole('link', { name: /Start lesson 1/ })).toHaveAttribute(
      'href',
      '#/lesson/m3-l1',
    )
    const missions = within(screen.getByRole('list', { name: 'Missions' }))
    expect(missions.getAllByRole('listitem')).toHaveLength(4)
    expect(missions.getAllByRole('link')).toHaveLength(1)
    expect(
      document.querySelectorAll('.lesson-card[aria-disabled="true"]'),
    ).toHaveLength(3)
    expect(
      document.querySelector('.journey__step.is-next .lesson-card'),
    ).toHaveTextContent('Find what you need')
    expect(document.querySelectorAll('.journey__step.is-upcoming')).toHaveLength(
      3,
    )
  })

  it('continues with the next incomplete lesson', () => {
    saveProgress({ ...defaultProgress(), completedLessons: ['m3-l1'] })
    render(<App />)
    expect(
      screen.getByRole('link', { name: /Continue learning/ }),
    ).toHaveAttribute('href', '#/lesson/m3-l2')
    expect(screen.getByText('1 of 4 completed')).toBeInTheDocument()
    expect(document.querySelectorAll('.journey__step.is-done')).toHaveLength(1)
    expect(document.querySelectorAll('.journey__step.is-next')).toHaveLength(1)
    expect(
      document.querySelectorAll('.journey__step.is-upcoming'),
    ).toHaveLength(2)
    expect(screen.getByText(/stamp earned/)).toBeInTheDocument()
  })

  it('offers review when every lesson is done', () => {
    saveProgress({
      ...defaultProgress(),
      completedLessons: ['m3-l1', 'm3-l2', 'm3-l3', 'm3-l4'],
    })
    render(<App />)
    expect(
      screen.getByRole('link', { name: /Review what you learned/ }),
    ).toHaveAttribute('href', '#/review')
    expect(screen.getByText('4 of 4 completed')).toBeInTheDocument()
  })

  it('shows a review callout when phrases are due', () => {
    saveProgress({
      ...defaultProgress(),
      items: {
        'm3-waar-1': {
          box: 0,
          due: new Date(Date.now() - day).toISOString(),
          mistakes: 0,
        },
      },
    })
    render(<App />)
    expect(
      screen.getByRole('link', { name: /1 phrase due for review/ }),
    ).toHaveAttribute('href', '#/review')
  })
})
