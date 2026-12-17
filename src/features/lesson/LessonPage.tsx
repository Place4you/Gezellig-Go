import { useEffect, useState } from 'react'
import DraftNotice from '../../components/DraftNotice'
import PhraseCard from '../../components/PhraseCard'
import { ArrowRightIcon, StarIcon } from '../../components/icons'
import { getItems, getLesson, lessons } from '../../lib/content'
import { awardStamps } from '../../lib/passport'
import { completeLesson, loadProgress, saveProgress } from '../../lib/progress'
import { enrollItems } from '../../lib/review'
import BossFight from './BossFight'
import DrillCard from './DrillCard'

const steps = [
  { id: 'scene', label: 'Scene' },
  { id: 'phrases', label: 'Phrases' },
  { id: 'practice', label: 'Practice' },
  { id: 'boss', label: 'Boss Fight' },
] as const

export default function LessonPage({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId)
  const [progress, setProgress] = useState(() => loadProgress())
  const [activeStep, setActiveStep] = useState(1)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        const first = visible[0]
        if (!first) return
        const index = steps.findIndex((step) => step.id === first.target.id)
        if (index !== -1) setActiveStep(index)
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    for (const step of steps) {
      const element = document.getElementById(step.id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [lessonId])

  if (!lesson) {
    return (
      <section className="friendly-state">
        <h2>Lesson not found</h2>
        <p>We could not find that mission. It may have moved.</p>
        <a className="btn btn--outline" href="#/">
          Back to the journey
        </a>
      </section>
    )
  }

  const items = getItems(lesson.itemIds)
  const currentLessonId = lesson.id
  const currentItemIds = items.map((item) => item.id)
  const lessonIndex = lessons.findIndex((entry) => entry.id === currentLessonId)
  const nextLesson = lessons[lessonIndex + 1]
  const isComplete = progress.completedLessons.includes(lesson.id)

  function handleBossPassed() {
    setProgress((current) => {
      // One object, one save: completion + stamps + first review enrollment.
      const next = awardStamps(
        enrollItems(
          completeLesson(current, currentLessonId),
          currentItemIds,
          new Date(),
        ),
        lessons,
      )
      saveProgress(next)
      return next
    })
  }

  function goToStep(index: number, id: string) {
    setActiveStep(index)
    const element = document.getElementById(id)
    if (!element) return
    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    element.scrollIntoView?.({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <article>
      <nav className="lesson-steps" aria-label="Lesson steps">
        <ol>
          {steps.map((step, index) => (
            <li key={step.id}>
              <button
                type="button"
                className={
                  index === activeStep
                    ? 'is-current'
                    : index < activeStep
                      ? 'is-passed'
                      : undefined
                }
                aria-current={index === activeStep ? 'step' : undefined}
                onClick={() => goToStep(index, step.id)}
              >
                <span className="lesson-steps__num" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="lesson-steps__label">{step.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <header className="lesson-header lesson-stage" id="scene">
        <p className="lesson-header__label">Mission</p>
        <h2>{lesson.mission}</h2>
        <p className="stage-note">
          {items.length} phrases, {lesson.drills.length} drills and one boss
          fight. Take your time.
        </p>
      </header>
      <DraftNotice />

      <section
        id="phrases"
        className="lesson-stage"
        aria-labelledby="phrases-title"
      >
        <h3 id="phrases-title" className="section-title">
          Phrases
        </h3>
        <p className="stage-note">
          Tap Slow if it feels fast - there is no rush.
        </p>

        <details className="sound-tip">
          <summary>Dutch sound quick tip</summary>
          <dl className="sound-tip__list">
            <div>
              <dt>g</dt>
              <dd>Like the ch in Scottish "loch" - a scrape at the back.</dd>
            </div>
            <div>
              <dt>ui</dt>
              <dd>Start from "ow", then round your lips - "huis".</dd>
            </div>
            <div>
              <dt>eu</dt>
              <dd>Round your lips and say "uh" - like French "deux".</dd>
            </div>
            <div>
              <dt>ij / ei</dt>
              <dd>Like "eye" with a short slide - "mijn", "trein".</dd>
            </div>
            <div>
              <dt>oe</dt>
              <dd>Like "oo" in "food" - "boek".</dd>
            </div>
          </dl>
          <p className="sound-tip__note">
            These hints are a draft until a native speaker checks them.
          </p>
        </details>

        <ol className="phrase-list" aria-label="Phrases">
          {items.map((item) => (
            <PhraseCard key={item.id} item={item} />
          ))}
        </ol>
      </section>

      <section
        id="practice"
        className="practice lesson-stage"
        aria-label="Practice"
      >
        <h3>Practice</h3>
        <p className="stage-note">
          Curveball alert: the cashier might say something unexpected.
        </p>
        {lesson.drills.map((drill) => (
          <DrillCard
            key={drill.id}
            drill={drill}
            items={getItems(drill.itemIds)}
            pool={items}
          />
        ))}
      </section>

      <div id="boss" className="lesson-stage">
        <p className="stage-note boss-note">
          Boss fight: listen, then answer. Two mistakes and you can retry -
          nothing is lost.
        </p>
        <BossFight lesson={lesson} items={items} onPassed={handleBossPassed} />
      </div>

      {isComplete && (
        <section className="lesson-complete-card" aria-label="Lesson completed">
          <span className="lesson-complete-card__stamp" aria-hidden="true">
            <StarIcon />
          </span>
          <p className="lesson-complete" role="status">
            Lesson complete. Your stamp is in the passport.
          </p>
          <p className="lesson-complete-card__text">
            Nice work - these phrases are now in your review queue.
          </p>
          <div className="lesson-complete-card__actions">
            <a className="btn btn--outline" href="#/">
              Back to journey
            </a>
            {nextLesson ? (
              <a className="btn btn--primary" href={`#/lesson/${nextLesson.id}`}>
                Next lesson
                <ArrowRightIcon />
              </a>
            ) : (
              <a className="btn btn--primary" href="#/passport">
                See your passport
              </a>
            )}
          </div>
        </section>
      )}
    </article>
  )
}
