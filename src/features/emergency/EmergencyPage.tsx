import AudioButton from '../../components/AudioButton'
import { items } from '../../lib/content'

export default function EmergencyPage() {
  const critical = items.filter((item) => item.critical)

  return (
    <section>
      <h2>Emergency</h2>
      <p className="emergency-call">
        Emergency in the Netherlands: <a href="tel:112">112</a> (police,
        fire, ambulance). For a doctor outside office hours, call the
        huisartsenpost in your area.
      </p>
      {import.meta.env.DEV && critical.some((item) => item.status === 'draft') && (
        <p className="emergency-draft">
          These phrases are drafts and still need native review.
        </p>
      )}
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
