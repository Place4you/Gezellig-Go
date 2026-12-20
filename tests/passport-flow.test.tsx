import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import {
  defaultProgress,
  loadProgress,
  saveProgress,
} from '../src/lib/progress'
import { openBoss } from './lesson-helpers'

const firstNode = 'Excuse me, where can I find the milk?'
const secondNode = 'The bread is at the bakery, on the left.'

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
})

function bossRegion() {
  return within(screen.getByRole('region', { name: 'Boss fight' }))
}

function clickCorrect(name: string) {
  fireEvent.click(bossRegion().getByRole('button', { name }))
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

describe('Passport stamp rule (boss success only)', () => {
  it('awards no stamp when the boss fight fails', () => {
    window.location.hash = '#/lesson/m3-l1'
    const { container } = render(<App />)
    openBoss()

    clickWrong(container, firstNode)
    clickWrong(container, firstNode)
    expect(screen.getByText('The boss won this time.')).toBeInTheDocument()

    const saved = loadProgress()
    expect(saved.completedLessons).toEqual([])
    expect(saved.stamps).toEqual([])
  })

  it('awards no stamp for an unfinished boss fight', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()

    clickCorrect(firstNode)
    expect(
      screen.getByRole('progressbar', { name: 'Boss progress' }),
    ).toHaveAttribute('aria-valuenow', '1')

    const saved = loadProgress()
    expect(saved.completedLessons).toEqual([])
    expect(saved.stamps).toEqual([])
  })

  it('awards the stamp on boss success and keeps it after a refresh', () => {
    window.location.hash = '#/lesson/m3-l1'
    const first = render(<App />)
    openBoss()

    clickCorrect(firstNode)
    clickCorrect(secondNode)
    expect(screen.getByText('You passed the boss!')).toBeInTheDocument()

    const saved = loadProgress()
    expect(saved.completedLessons).toEqual(['m3-l1'])
    expect(saved.stamps).toEqual(['lesson:m3-l1'])

    first.unmount()
    window.location.hash = '#/passport'
    render(<App />)
    expect(screen.getByText('1 of 4 lessons completed.')).toBeInTheDocument()
  })

  it('keeps stamps that were already earned', () => {
    saveProgress({
      ...defaultProgress(),
      completedLessons: ['m3-l2'],
      stamps: ['lesson:m3-l2'],
    })
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()

    clickCorrect(firstNode)
    clickCorrect(secondNode)

    const saved = loadProgress()
    expect(saved.completedLessons).toEqual(['m3-l2', 'm3-l1'])
    expect(saved.stamps).toContain('lesson:m3-l2')
    expect(saved.stamps).toContain('lesson:m3-l1')
  })
})
