import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Item, Lesson } from '../src/content/schema'
import BossFight from '../src/features/lesson/BossFight'

const item = (overrides: Partial<Item>): Item => ({
  id: 'a',
  nl: 'Mag ik een tasje?',
  en: 'Could I have a bag?',
  register: 'formal',
  critical: false,
  speaker: 'learner',
  pronunciationTip: 'tip',
  audio: 'audio/a.mp3',
  audioSlow: 'audio/a-slow.mp3',
  status: 'draft',
  ...overrides,
})

const items: Item[] = [
  item({}),
  item({ id: 'b', nl: 'Kan ik pinnen?', en: 'Can I pay by card?' }),
  item({
    id: 'c',
    nl: 'Goedemiddag.',
    en: 'Good afternoon.',
    speaker: 'local',
  }),
]

const lesson: Lesson = {
  id: 'test-lesson',
  moduleId: 'module-3',
  mission: 'Test mission',
  scene: 'Test scene.',
  itemIds: ['a', 'b'],
  drills: [{ id: 'd1', type: 'listen', itemIds: ['a'] }],
  boss: {
    nodes: [
      { id: 'n1', itemId: 'a' },
      { id: 'n2', itemId: 'b' },
    ],
    passRule: 'Finish all nodes with fewer than 2 mistakes.',
  },
}

afterEach(() => {
  cleanup()
})

describe('BossFight', () => {
  it('passes when both nodes are answered correctly', () => {
    render(<BossFight lesson={lesson} items={items} />)
    fireEvent.click(screen.getByRole('button', { name: 'Could I have a bag?' }))
    fireEvent.click(screen.getByRole('button', { name: 'Can I pay by card?' }))
    expect(screen.getByRole('status')).toHaveTextContent('You passed the boss!')
  })

  it('calls onPassed once when the boss is beaten', () => {
    const onPassed = vi.fn()
    render(<BossFight lesson={lesson} items={items} onPassed={onPassed} />)
    fireEvent.click(screen.getByRole('button', { name: 'Could I have a bag?' }))
    fireEvent.click(screen.getByRole('button', { name: 'Can I pay by card?' }))
    expect(onPassed).toHaveBeenCalledTimes(1)
  })

  it('shows an unexpected reply, lets the learner repeat, then fails after two mistakes', () => {
    render(<BossFight lesson={lesson} items={items} />)
    fireEvent.click(screen.getByRole('button', { name: 'Good afternoon.' }))
    expect(screen.getByRole('status')).toHaveTextContent('Unexpected reply!')

    fireEvent.click(screen.getByRole('button', { name: 'Please repeat' }))
    expect(screen.queryByText('Unexpected reply!')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Good afternoon.' }))
    expect(screen.getByRole('status')).toHaveTextContent(
      'The boss won this time.',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(
      screen.getByRole('progressbar', { name: 'Boss progress' }),
    ).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByText('2 lives left')).toBeInTheDocument()
  })
})
