import type { Item } from '../content/schema'
import AudioButton from './AudioButton'
import RecordButton from './RecordButton'

export default function PhraseCard({ item }: { item: Item }) {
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
        <RecordButton text={item.nl} />
      </div>
    </li>
  )
}
