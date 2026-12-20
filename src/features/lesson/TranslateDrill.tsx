import { useState, type FormEvent } from 'react'
import type { Item } from '../../content/schema'
import { normalizeAnswer } from './drills'

export default function TranslateDrill({
  item,
  onAnswered,
}: {
  item: Item
  onAnswered?: () => void
}) {
  const [value, setValue] = useState('')
  const [checked, setChecked] = useState<boolean | null>(null)

  function check(event: FormEvent) {
    event.preventDefault()
    setChecked(normalizeAnswer(value) === normalizeAnswer(item.en))
    onAnswered?.()
  }

  return (
    <div className="drill">
      <form onSubmit={check}>
        <p className="drill__prompt">Translate into English:</p>
        <p lang="nl" className="drill__phrase">
          {item.nl}
        </p>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label="Your translation"
          autoComplete="off"
        />
        <button type="submit" disabled={value.trim() === ''}>
          Check
        </button>
      </form>
      {checked !== null && (
        <p role="status">
          {checked ? 'Correct!' : `Not quite. The answer is "${item.en}".`}
        </p>
      )}
    </div>
  )
}
