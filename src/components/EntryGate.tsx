import type { EntryChoice } from '../lib/profile'

/**
 * First-visit prompt. It never blocks Emergency: the 112 sheet is one tap
 * away, and "Continue as guest" needs no account.
 */
export default function EntryGate({
  onChoose,
}: {
  onChoose: (choice: EntryChoice) => void
}) {
  return (
    <section className="entry-gate" aria-labelledby="entry-title">
      <p className="entry-gate__eyebrow">Welcome to Gezellig Go</p>
      <h2 id="entry-title">Survival Dutch, one mission at a time.</h2>
      <p className="entry-gate__text">
        Short supermarket missions with audio, speaking practice and a boss
        fight. No account needed.
      </p>
      <div className="entry-gate__actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onChoose('guest')}
        >
          Continue as guest
        </button>
        <a
          className="btn btn--outline"
          href="#/profile"
          onClick={() => onChoose('account')}
        >
          Sign in / Sign up
        </a>
      </div>
      <p className="entry-gate__emergency">
        Need help now?{' '}
        <a href="#/emergency">Emergency (112)</a> works without an account.
      </p>
    </section>
  )
}
