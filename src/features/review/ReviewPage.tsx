import { useState } from 'react'
import AudioButton from '../../components/AudioButton'
import { getItems } from '../../lib/content'
import { loadProgress, saveProgress, type Progress } from '../../lib/progress'
import { getActiveProfileId } from '../../lib/profile'
import { reviewQueue, scheduleItem } from '../../lib/review'
import { syncInBackground } from '../../lib/sync'

type Session = {
  progress: Progress
  ids: string[]
  index: number
  gotIt: number
  again: number
  revealed: boolean
  saveFailed: boolean
}

function startSession(progress: Progress): Session {
  return {
    progress,
    // Unknown ids are dropped; the session only shows real content.
    ids: getItems(reviewQueue(progress, new Date())).map((item) => item.id),
    index: 0,
    gotIt: 0,
    again: 0,
    revealed: false,
    saveFailed: false,
  }
}

export default function ReviewPage() {
  const [session, setSession] = useState<Session>(() =>
    startSession(loadProgress(undefined, getActiveProfileId())),
  )

  const currentId = session.ids[session.index]
  const current = currentId ? getItems([currentId])[0] : undefined
  const total = session.ids.length
  const finished = session.index >= total

  function reveal() {
    setSession({ ...session, revealed: true })
  }

  function answer(correct: boolean) {
    if (!current) return
    const progress = scheduleItem(
      session.progress,
      current.id,
      correct,
      new Date(),
    )
    const saved = saveProgress(
      progress,
      undefined,
      getActiveProfileId(),
    )
    if (session.index + 1 >= total) void syncInBackground()
    setSession({
      progress,
      ids: session.ids,
      index: session.index + 1,
      gotIt: session.gotIt + (correct ? 1 : 0),
      again: session.again + (correct ? 0 : 1),
      revealed: false,
      saveFailed: !saved,
    })
  }

  function restart() {
    setSession(startSession(session.progress))
  }

  return (
    <section className="review">
      <h2>Review</h2>

      {total === 0 && (
        <div className="review-empty">
          <p className="review-empty__title">Nothing due for review.</p>
          <p>
            That is a good thing. New phrases arrive here about a day after
            you finish a lesson.
          </p>
          <a className="btn btn--outline" href="#/">
            Browse lessons
          </a>
        </div>
      )}

      {total > 0 && finished && (
        <div className="review-summary">
          <p className="review-summary__title">Review session complete.</p>
          <p>
            {session.gotIt} got it · {session.again} again
          </p>
          <p>That is the whole queue. New reviews appear as they become due.</p>
          {session.saveFailed && (
            <p className="review-save-error" role="status">
              Could not save your progress on this device.
            </p>
          )}
          <div className="review-summary__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={restart}
            >
              Review again
            </button>
            <a className="btn btn--outline" href="#/">
              Back to lessons
            </a>
          </div>
        </div>
      )}

      {total > 0 && !finished && current && (
        <div className="review-session">
          <div className="review-session__head">
            <p>
              {total} {total === 1 ? 'phrase' : 'phrases'} due
            </p>
            <p>
              Phrase {session.index + 1} of {total}
            </p>
          </div>
          <div
            className="review-progress"
            role="progressbar"
            aria-label="Review progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={session.index}
          >
            <span
              className="review-progress__fill"
              style={{ width: `${(session.index / total) * 100}%` }}
            />
          </div>

          <article className="review-card" aria-label="Phrase to review">
            <div className="phrase-card__top">
              <p lang="nl" className="phrase-card__nl">
                {current.nl}
              </p>
              {current.critical && (
                <span className="badge badge--critical">must know</span>
              )}
            </div>
            <div className="phrase-card__audio">
              <AudioButton
                src={current.audio}
                label="Play"
                text={current.nl}
              />
              <AudioButton
                src={current.audioSlow}
                label="Slow"
                text={current.nl}
                slow
              />
            </div>

            {session.revealed ? (
              <>
                <p lang="en" className="phrase-card__en">
                  {current.en}
                </p>
                <p className="phrase-card__meta">
                  {current.speaker === 'local' ? 'Local reply' : 'You say'} ·{' '}
                  {current.register}
                </p>
                <p className="phrase-card__tip">
                  {current.pronunciationTip}
                </p>
                <div className="review-card__actions">
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={() => answer(false)}
                  >
                    Again
                  </button>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => answer(true)}
                  >
                    Got it
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="btn btn--primary review-card__reveal"
                onClick={reveal}
              >
                Show meaning
              </button>
            )}
          </article>

          {session.saveFailed && (
            <p className="review-save-error" role="status">
              Could not save your progress on this device.
            </p>
          )}
        </div>
      )}

      {total > 0 && !finished && !current && (
        <p>This phrase is no longer available.</p>
      )}
    </section>
  )
}
