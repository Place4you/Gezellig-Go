import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { getItems, getLesson } from '../src/lib/content'
import { openBoss, startLesson } from './lesson-helpers'

const lesson = getLesson('m3-l1')
if (!lesson) throw new Error('test data: m3-l1 missing')
const bossNodes = lesson.boss.nodes
const lessonItems = getItems(lesson.itemIds)

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

describe('Guided lesson flow', () => {
  it('shows the four lesson steps and enforces their order', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    const steps = within(
      screen.getByRole('navigation', { name: 'Lesson steps' }),
    )
    for (const label of ['Scene', 'Phrases', 'Practice', 'Boss Fight']) {
      expect(steps.getByRole('button', { name: label })).toBeInTheDocument()
    }
    // Strictly linear: later stages are locked until the earlier ones finish.
    expect(steps.getByRole('button', { name: 'Phrases' })).toBeDisabled()
    expect(steps.getByRole('button', { name: 'Boss Fight' })).toBeDisabled()

    startLesson()
    expect(steps.getByRole('button', { name: 'Phrases' })).toHaveAttribute(
      'aria-current',
      'step',
    )
    expect(steps.getByRole('button', { name: 'Practice' })).toBeDisabled()

    // Completed stages stay re-visitable.
    fireEvent.click(steps.getByRole('button', { name: 'Scene' }))
    expect(steps.getByRole('button', { name: 'Scene' })).toHaveAttribute(
      'aria-current',
      'step',
    )
  })

  it('offers a collapsible Dutch sound quick tip', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    startLesson()
    expect(screen.getByText('Dutch sound quick tip')).toBeInTheDocument()
    for (const sound of ['g', 'ui', 'eu', 'ij / ei', 'oe']) {
      expect(screen.getByText(sound)).toBeInTheDocument()
    }
  })

  it('shows a register badge on the phrase cards', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    startLesson()
    expect(screen.getAllByText('formal u').length).toBeGreaterThan(0)
  })

  it('celebrates completion with a stamp and journey actions', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    openBoss()
    const boss = within(screen.getByRole('region', { name: 'Boss fight' }))
    for (const node of bossNodes) {
      const item = lessonItems.find((entry) => entry.id === node.itemId)
      if (!item) throw new Error(`test data: item ${node.itemId} missing`)
      fireEvent.click(boss.getByRole('button', { name: item.en }))
    }

    expect(
      screen.getByText('Lesson complete. Your stamp is in the passport.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Nice work - these phrases are now in your review queue.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to journey' }),
    ).toHaveAttribute('href', '#/')
    expect(screen.getByRole('link', { name: /Next lesson/ })).toHaveAttribute(
      'href',
      '#/lesson/m3-l2',
    )
  })
})
