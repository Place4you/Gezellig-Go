import AudioButton from '../../components/AudioButton'
import DraftNotice from '../../components/DraftNotice'
import { PhoneIcon } from '../../components/icons'
import type { Item } from '../../content/schema'
import { items } from '../../lib/content'

/**
 * 112 covers emergencies; among the phrases, the "something went wrong"
 * ones (asking for help, understanding the cashier) come first, then money,
 * then finding your way. Array.prototype.sort is stable, so content order
 * is kept inside a group.
 */
const helpFirst = ['m3-probleem', 'm3-kas', 'm3-kassa', 'm3-waar']

function priority(item: Item): number {
  const group = item.id.split('-').slice(0, 2).join('-')
  const index = helpFirst.indexOf(group)
  return index === -1 ? helpFirst.length : index
}

export default function EmergencyPage() {
  const critical = items
    .filter((item) => item.critical)
    .slice()
    .sort((a, b) => priority(a) - priority(b))

  return (
    <section>
      <h2>Emergency</h2>
      <section className="emergency-call" aria-labelledby="emergency-call-title">
        <div className="emergency-call__copy">
          <p id="emergency-call-title" className="emergency-call__title">
            Emergency in the Netherlands
          </p>
          <p className="emergency-call__text">
            Police, fire or ambulance. For a doctor outside office hours, call
            the huisartsenpost in your area.
          </p>
        </div>
        <a className="emergency-call__button" href="tel:112">
          <PhoneIcon />
          <span>Call 112</span>
        </a>
      </section>
      {import.meta.env.DEV && critical.some((item) => item.status === 'draft') && (
        <p className="emergency-draft">
          These phrases are drafts and still need native review.
        </p>
      )}
      <DraftNotice />
      <ul className="emergency-list" aria-label="Must-know phrases">
        {critical.map((item) => (
          <li key={item.id} className="emergency-item">
            <p lang="nl" className="phrase-card__nl">
              {item.nl}
            </p>
            <p lang="en" className="phrase-card__en">
              {item.en}
            </p>
            <div className="phrase-card__audio">
              <AudioButton src={item.audio} label="Play" text={item.nl} />
              <AudioButton
                src={item.audioSlow}
                label="Slow"
                text={item.nl}
                slow
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
