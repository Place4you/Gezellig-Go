import { useMemo, useState } from 'react'
import type { Item } from '../../content/schema'
import { normalizeAnswer, shuffleTokens, splitWords } from './drills'

export default function OrderDrill({
  item,
  onAnswered,
}: {
  item: Item
  onAnswered?: () => void
}) {
  const tokens = useMemo(() => {
    const words = splitWords(item.nl).map((word, position) => ({
      word,
      position,
    }))
    return shuffleTokens(words, item.id)
  }, [item.id, item.nl])

  const [selected, setSelected] = useState<number[]>([])
  const [checked, setChecked] = useState<boolean | null>(null)

  const answer = selected.map((index) => tokens[index].word).join(' ')

  function check() {
    setChecked(normalizeAnswer(answer) === normalizeAnswer(item.nl))
    onAnswered?.()
  }

  function reset() {
    setSelected([])
    setChecked(null)
  }

  return (
    <div className="drill">
      <p className="drill__prompt">Put the words in the right order:</p>
      <p className="drill__translation">{item.en}</p>
      <ul className="drill__tokens">
        {tokens.map((token, index) => (
          <li key={index}>
            <button
              type="button"
              onClick={() => setSelected([...selected, index])}
              disabled={selected.includes(index) || checked !== null}
            >
              {token.word}
            </button>
          </li>
        ))}
      </ul>
      <p className="drill__answer">Your answer: {answer || '…'}</p>
      <button type="button" onClick={check} disabled={selected.length === 0}>
        Check
      </button>
      <button type="button" onClick={reset}>
        Reset
      </button>
      {checked !== null && (
        <p role="status">
          {checked
            ? 'Correct!'
            : `Not quite. The answer is "${item.nl}".`}
        </p>
      )}
    </div>
  )
}
