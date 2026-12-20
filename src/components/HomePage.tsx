import { useState } from 'react'
import { getItems, lessons } from '../lib/content'
import { getModuleMeta } from '../lib/modules'
import { loadProgress } from '../lib/progress'
import {
  getActiveProfileId,
  needsEntryGate,
  setEntryChoice,
} from '../lib/profile'
import { reviewQueue } from '../lib/review'
import EntryGate from './EntryGate'
import {
  ArrowRightIcon,
  CheckIcon,
  InfoIcon,
  LockIcon,
  StarIcon,
} from './icons'

type Step = 'done' | 'next' | 'upcoming'

export default function HomePage() {
  const [entered, setEntered] = useState(() => !needsEntryGate())

  if (!entered) {
    return (
      <EntryGate
        onChoose={(choice) => {
          setEntryChoice(choice)
          setEntered(true)
        }}
      />
    )
  }

  const progress = loadProgress(undefined, getActiveProfileId())
  const completed = new Set(progress.completedLessons)
  const moduleId = lessons[0]?.moduleId ?? 'module-3'
  const meta = getModuleMeta(moduleId)
  const nextLesson = lessons.find((lesson) => !completed.has(lesson.id))
  const dueCount = reviewQueue(progress, new Date()).length
  const done = lessons.filter((lesson) => completed.has(lesson.id)).length
  const percent =
    lessons.length === 0 ? 0 : Math.round((done / lessons.length) * 100)

  const ctaHref = nextLesson ? `#/lesson/${nextLesson.id}` : '#/review'
  const ctaLabel = nextLesson
    ? done === 0
      ? 'Start lesson 1'
      : 'Continue learning'
    : 'Review what you learned'

  function stepFor(lessonId: string): Step {
    if (completed.has(lessonId)) return 'done'
    return nextLesson?.id === lessonId ? 'next' : 'upcoming'
  }

  return (
    <section>
      <h2>Welcome!</h2>
      <p>Survival Dutch, one mission at a time.</p>

      <section className="hero" aria-labelledby="hero-title">
        <p className="hero__eyebrow">
          Module {meta.number} · {meta.theme}
        </p>
        <h3 id="hero-title" className="hero__title">
          Zero Dutch? Start here.
        </h3>
        <p className="hero__text">
          Short missions for real Dutch moments - no grammar first.
        </p>
        <a className="btn btn--primary hero__cta" href={ctaHref}>
          {ctaLabel}
          <ArrowRightIcon />
        </a>
        <div className="hero__progress">
          <div
            className="module-card__bar"
            role="progressbar"
            aria-label={`Module ${meta.number} progress`}
            aria-valuemin={0}
            aria-valuemax={lessons.length}
            aria-valuenow={done}
          >
            <span
              className="module-card__bar-fill"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="hero__progress-text">
            {done} of {lessons.length} completed
          </p>
        </div>
      </section>

      <section className="how" aria-labelledby="how-title">
        <h3 id="how-title" className="section-title">
          How this works
        </h3>
        <ol className="how-steps">
          <li className="how-step">
            <span className="how-step__num" aria-hidden="true">
              1
            </span>
            <span className="how-step__label">Listen</span>
            <span className="how-step__hint">Hear the phrase</span>
          </li>
          <li className="how-step">
            <span className="how-step__num" aria-hidden="true">
              2
            </span>
            <span className="how-step__label">Say it aloud</span>
            <span className="how-step__hint">Record and compare</span>
          </li>
          <li className="how-step">
            <span className="how-step__num" aria-hidden="true">
              3
            </span>
            <span className="how-step__label">Survive the reply</span>
            <span className="how-step__hint">Boss fight</span>
          </li>
        </ol>
      </section>

      {dueCount > 0 && (
        <a className="review-callout" href="#/review">
          <span className="review-callout__icon" aria-hidden="true">
            <StarIcon />
          </span>
          <span className="review-callout__body">
            <span className="review-callout__title">
              {dueCount} {dueCount === 1 ? 'phrase' : 'phrases'} due for review
            </span>
            <span className="review-callout__hint">
              A few minutes keeps them fresh.
            </span>
          </span>
          <ArrowRightIcon />
        </a>
      )}

      <section aria-labelledby="journey-title">
        <h3 id="journey-title" className="section-title">
          Your journey
        </h3>
        <p className="journey-note">
          Missions unlock in order - finish one to open the next.
        </p>
        <ol className="lesson-list journey" aria-label="Missions">
          {lessons.map((lesson, index) => {
            const step = stepFor(lesson.id)
            const isDone = step === 'done'
            const previous = lessons[index - 1]
            const locked = index > 0 && previous !== undefined && !completed.has(previous.id)
            const phraseCount = getItems(lesson.itemIds).length
            const cardBody = (
              <>
                <span className="lesson-card__body">
                  <span className="lesson-card__mission">
                    {lesson.mission}
                  </span>
                  <span className="lesson-card__meta">
                    {phraseCount} phrases · ~6 min
                    {isDone
                      ? ' · stamp earned'
                      : locked
                        ? ' · finish the previous mission'
                        : ''}
                  </span>
                </span>
                <span className="lesson-card__status" aria-hidden="true">
                  {isDone ? (
                    <StarIcon />
                  ) : locked ? (
                    <LockIcon />
                  ) : (
                    <ArrowRightIcon />
                  )}
                </span>
              </>
            )
            return (
              <li key={lesson.id} className={`journey__step is-${step}`}>
                <span className="journey__dot" aria-hidden="true">
                  {isDone ? (
                    <CheckIcon />
                  ) : step === 'next' ? (
                    index + 1
                  ) : (
                    <LockIcon />
                  )}
                </span>
                {locked ? (
                  <span
                    className="lesson-card is-locked"
                    aria-disabled="true"
                    aria-label={`${lesson.mission} locked`}
                  >
                    {cardBody}
                  </span>
                ) : (
                  <a
                    className={isDone ? 'lesson-card is-done' : 'lesson-card'}
                    href={`#/lesson/${lesson.id}`}
                    aria-label={`${lesson.mission} ${phraseCount} phrases${
                      isDone ? ', completed' : ''
                    }`}
                  >
                    {cardBody}
                  </a>
                )}
              </li>
            )
          })}
        </ol>
      </section>

      <p className="home-about">
        <a className="about-link" href="#/about">
          <InfoIcon />
          About this app
        </a>
      </p>
    </section>
  )
}
