import { useState } from 'react'
import type { Item } from '../content/schema'
import { speechPasses } from '../lib/speech-score'
import AudioButton from './AudioButton'
import RecordButton, { type RecordResult } from './RecordButton'

export default function PhraseCard({
  item,
  passed = false,
  onPassed,
}: {
  item: Item
  passed?: boolean
  onPassed?: () => void
}) {
  const [result, setResult] = useState<RecordResult | null>(null)

  function handleResult(next: RecordResult) {
    setResult(next)
    if (next.score !== null && speechPasses(next.score)) onPassed?.()
    if (next.score === null && next.reason === 'self-check') onPassed?.()
  }

  const passedNow =
    passed ||
    (result?.score !== null &&
      result?.score !== undefined &&
      speechPasses(result.score)) ||
    (result?.score === null && result.reason === 'self-check')

  const registerLabel =
    item.register === 'formal'
      ? 'formal u'
      : item.register === 'informal'
        ? 'informal je'
        : 'neutral'

  return (
    <li className="phrase-card">
      <div className="phrase-card__top">
        <p lang="nl" className="phrase-card__nl">
          {item.nl}
        </p>
        {passedNow && <span className="badge badge--passed">passed</span>}
        {item.register !== 'neutral' && (
          <span className="badge badge--register">{registerLabel}</span>
        )}
        {item.critical && <span className="badge badge--critical">must know</span>}
        {import.meta.env.DEV && item.status === 'draft' && (
          <span className="badge">draft</span>
        )}
      </div>
      <p lang="en" className="phrase-card__en">
        {item.en}
      </p>
      <p className="phrase-card__meta">
        {item.speaker === 'local' ? 'Local reply' : 'You say'} · {registerLabel}
      </p>
      <p className="phrase-card__tip">{item.pronunciationTip}</p>
      <div className="phrase-card__audio">
        <AudioButton src={item.audio} label="Play" text={item.nl} />
        <AudioButton src={item.audioSlow} label="Slow" text={item.nl} slow />
      </div>
      <div className="phrase-card__practice">
        <RecordButton text={item.nl} onResult={handleResult} />
      </div>
      {result &&
        (result.score !== null ? (
          speechPasses(result.score) ? (
            <p className="phrase-reward" role="status">
              ★ Phrase passed · +10 XP
            </p>
          ) : (
            <p className="phrase-reward phrase-reward--retry" role="status">
              Score {result.score}/10 - aim for 7 or higher, then try again.
            </p>
          )
        ) : result.reason === 'self-check' ? (
          <p className="phrase-reward" role="status">
            ★ Self-check passed · +10 XP
          </p>
        ) : null)}
    </li>
  )
}
