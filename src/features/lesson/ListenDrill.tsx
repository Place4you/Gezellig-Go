import { useState } from 'react'
import type { Item } from '../../content/schema'
import AudioButton from '../../components/AudioButton'
import { buildOptions } from './drills'

export default function ListenDrill({
  item,
  pool,
  onAnswered,
}: {
  item: Item
  pool: Item[]
  onAnswered?: () => void
}) {
  const [answer, setAnswer] = useState<string | null>(null)
  const [showText, setShowText] = useState(false)
  const options = buildOptions(
    item.en,
    pool.map((entry) => entry.en),
  )
  const correct = answer === item.en

  return (
    <div className="drill">
      <p className="drill__prompt">Listen and choose the meaning.</p>
      <AudioButton src={item.audio} label="Play" text={item.nl} />
      {(showText || answer !== null) && (
        <p lang="nl" className="drill__phrase">
          {item.nl}
        </p>
      )}
      {!showText && answer === null && (
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => setShowText(true)}
        >
          Show text
        </button>
      )}
      <div className="drill__options">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => {
              setAnswer(option)
              onAnswered?.()
            }}
            disabled={answer !== null}
            className={
              answer === null
                ? undefined
                : option === item.en
                  ? 'is-correct'
                  : option === answer
                    ? 'is-wrong'
                    : undefined
            }
          >
            {option}
          </button>
        ))}
      </div>
      {answer !== null && (
        <p role="status">
          {correct ? 'Correct!' : `Not quite. The answer is "${item.en}".`}
        </p>
      )}
    </div>
  )
}
