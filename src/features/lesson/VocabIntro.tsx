import type { Item } from '../../content/schema'
import AudioButton from '../../components/AudioButton'

/**
 * Brief pre-drill scaffolding for a translation task: the phrase, its meaning
 * and audio, plus a non-punitive hint. It never blocks the drill below.
 */
export default function VocabIntro({ item }: { item: Item }) {
  return (
    <aside className="vocab-intro" aria-label="New vocab">
      <p className="vocab-intro__label">New vocab</p>
      <p lang="nl" className="vocab-intro__nl">
        {item.nl}
      </p>
      <p lang="en" className="vocab-intro__en">
        {item.en}
      </p>
      <div className="phrase-card__audio">
        <AudioButton src={item.audio} label="Play" text={item.nl} />
        <AudioButton src={item.audioSlow} label="Slow" text={item.nl} slow />
      </div>
      <details className="vocab-intro__peek">
        <summary>Peek / hint</summary>
        <p>{item.pronunciationTip}</p>
      </details>
    </aside>
  )
}
