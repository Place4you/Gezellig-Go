import { fireEvent, screen, within } from '@testing-library/react'

/** Test helpers for the strictly stepped lesson flow. */

export function startLesson() {
  fireEvent.click(screen.getByRole('button', { name: 'Start phrases' }))
}

export function passCurrentPhrase() {
  fireEvent.click(screen.getByRole('button', { name: 'I said it aloud' }))
}

/** Starts the lesson and passes every phrase so Practice unlocks. */
export function passAllPhrases() {
  startLesson()
  const progress = screen.getByRole('progressbar', { name: 'Phrase progress' })
  const total = Number(progress.getAttribute('aria-valuemax') ?? '0')
  for (let index = 0; index < total; index++) {
    passCurrentPhrase()
    if (index < total - 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    }
  }
}

/** Answers every drill in Practice with any answer (completion, not accuracy). */
export function answerAllDrills() {
  const cards = screen.getAllByRole('region', { name: /^Drill / })
  for (const card of cards) {
    const scope = within(card)
    const options = card.querySelector('.drill__options')
    if (options) {
      const firstOption = options.querySelector('button')
      if (firstOption) fireEvent.click(firstOption)
      continue
    }
    const input = card.querySelector('input')
    if (input) {
      fireEvent.change(input, { target: { value: 'x' } })
      fireEvent.click(scope.getByRole('button', { name: 'Check' }))
      continue
    }
    const tokens = card.querySelectorAll('.drill__tokens button')
    tokens.forEach((token) => fireEvent.click(token))
    fireEvent.click(scope.getByRole('button', { name: 'Check' }))
  }
}

export function openPractice() {
  passAllPhrases()
  fireEvent.click(screen.getByRole('button', { name: 'Next stage' }))
}

export function openBoss() {
  openPractice()
  answerAllDrills()
  fireEvent.click(screen.getByRole('button', { name: 'Next stage' }))
}
