import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Drill, Item } from '../src/content/schema'
import DrillCard from '../src/features/lesson/DrillCard'
import ListenDrill from '../src/features/lesson/ListenDrill'
import OrderDrill from '../src/features/lesson/OrderDrill'
import TranslateDrill from '../src/features/lesson/TranslateDrill'

const item: Item = {
  id: 'test-1',
  nl: 'Mag ik een tasje?',
  en: 'Could I have a bag?',
  register: 'formal',
  critical: false,
  speaker: 'learner',
  pronunciationTip: 'tip',
  audio: 'audio/test-1.mp3',
  audioSlow: 'audio/test-1-slow.mp3',
  status: 'draft',
}

const pool: Item[] = [
  item,
  { ...item, id: 'test-2', nl: 'Dank u wel.', en: 'Thank you!' },
  { ...item, id: 'test-3', nl: 'Hoeveel is het?', en: 'How much is it?' },
]

afterEach(() => {
  cleanup()
})

describe('ListenDrill', () => {
  it('accepts the correct meaning', () => {
    render(<ListenDrill item={item} pool={pool} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Could I have a bag?' }),
    )
    expect(screen.getByRole('status')).toHaveTextContent('Correct!')
  })

  it('shows the Dutch text after answering', () => {
    render(<ListenDrill item={item} pool={pool} />)
    expect(screen.queryByText('Mag ik een tasje?')).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Could I have a bag?' }),
    )
    expect(screen.getByText('Mag ik een tasje?')).toBeInTheDocument()
  })

  it('explains a wrong answer', () => {
    render(<ListenDrill item={item} pool={pool} />)
    fireEvent.click(screen.getByRole('button', { name: 'Thank you!' }))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Not quite. The answer is "Could I have a bag?".',
    )
  })
})

describe('TranslateDrill', () => {
  it('ignores case and punctuation', () => {
    render(<TranslateDrill item={item} />)
    fireEvent.change(screen.getByLabelText('Your translation'), {
      target: { value: 'could i have a bag' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status')).toHaveTextContent('Correct!')
  })

  it('explains a wrong translation', () => {
    render(<TranslateDrill item={item} />)
    fireEvent.change(screen.getByLabelText('Your translation'), {
      target: { value: 'thank you' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status')).toHaveTextContent('Not quite.')
  })
})

describe('OrderDrill', () => {
  it('accepts the words in the right order', () => {
    render(<OrderDrill item={item} />)
    for (const word of ['Mag', 'ik', 'een', 'tasje?']) {
      fireEvent.click(screen.getByRole('button', { name: word }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status')).toHaveTextContent('Correct!')
  })

  it('rejects the wrong order and can reset', () => {
    render(<OrderDrill item={item} />)
    for (const word of ['tasje?', 'een', 'ik', 'Mag']) {
      fireEvent.click(screen.getByRole('button', { name: word }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status')).toHaveTextContent('Not quite.')
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('Your answer: …')).toBeInTheDocument()
  })
})

describe('DrillCard scaffolding', () => {
  const translateDrill: Drill = {
    id: 'd-translate',
    type: 'translate',
    itemIds: [item.id],
  }

  it('introduces new vocab with audio and meaning before a translation task', () => {
    render(<DrillCard drill={translateDrill} items={[item]} pool={pool} />)

    const intro = screen.getByRole('complementary', { name: 'New vocab' })
    expect(intro).toHaveTextContent('Mag ik een tasje?')
    expect(intro).toHaveTextContent('Could I have a bag?')
    expect(
      within(intro).getByRole('button', { name: 'Play: Mag ik een tasje?' }),
    ).toBeInTheDocument()
    expect(
      within(intro).getByRole('button', { name: 'Slow: Mag ik een tasje?' }),
    ).toBeInTheDocument()
    expect(within(intro).getByText('Peek / hint')).toBeInTheDocument()
    // The hint is optional: the drill itself stays usable.
    expect(screen.getByLabelText('Your translation')).toBeInTheDocument()
  })

  it('reports an answered drill to the lesson stage', () => {
    const answered = vi.fn()
    render(
      <DrillCard
        drill={translateDrill}
        items={[item]}
        pool={pool}
        onAnswered={answered}
      />,
    )
    fireEvent.change(screen.getByLabelText('Your translation'), {
      target: { value: 'x' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(answered).toHaveBeenCalledWith('d-translate')
  })
})
