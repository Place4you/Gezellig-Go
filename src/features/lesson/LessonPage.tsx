import { useRef, useState, type TouchEvent } from 'react'
import DraftNotice from '../../components/DraftNotice'
import PhraseCard from '../../components/PhraseCard'
import { ArrowRightIcon, StarIcon } from '../../components/icons'
import { getItems, getLesson, lessons } from '../../lib/content'
import { getModuleMeta, moduleProgress } from '../../lib/modules'
import { awardStamps } from '../../lib/passport'
import { completeLesson, loadProgress, saveProgress } from '../../lib/progress'
import { getActiveProfileId } from '../../lib/profile'
import { enrollItems } from '../../lib/review'
import { syncInBackground } from '../../lib/sync'
import BossFight from './BossFight'
import DrillCard from './DrillCard'

const steps = [
  { id: 'scene', label: 'Scene' },
  { id: 'phrases', label: 'Phrases' },
  { id: 'practice', label: 'Practice' },
  { id: 'boss', label: 'Boss Fight' },
] as const

const swipeThresholdPx = 50

export default function LessonPage({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId)
  const [progress, setProgress] = useState(() =>
    loadProgress(undefined, getActiveProfileId()),
  )
  const [stageIndex, setStageIndex] = useState(0)
  const [cardIndex, setCardIndex] = useState(0)
  const [sceneStarted, setSceneStarted] = useState(false)
  const [answeredDrills, setAnsweredDrills] = useState<Set<string>>(
    () => new Set(),
  )
  const [passedCards, setPassedCards] = useState<Set<string>>(() => new Set())
  const touchStartX = useRef<number | null>(null)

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
  const moduleMeta = getModuleMeta(lesson.moduleId)
  const moduleLessons = lessons.filter(
    (entry) => entry.moduleId === lesson.moduleId,
  )
  const moduleStats = moduleProgress(progress.completedLessons, moduleLessons)
  const currentItem = items[cardIndex]
  const currentPassed = currentItem ? passedCards.has(currentItem.id) : false

  // Strict order: Scene -> Phrases -> Practice -> Boss Fight.
  const phrasesDone =
    items.length === 0 || items.every((item) => passedCards.has(item.id))
  const practiceDone = answeredDrills.size >= lesson.drills.length
  const stageComplete = [sceneStarted, phrasesDone, practiceDone, isComplete]
  let maxUnlockedStage = 0
  for (let index = 0; index < stageComplete.length; index++) {
    if (!stageComplete[index]) break
    maxUnlockedStage = Math.min(index + 1, steps.length - 1)
  }

  function handleBossPassed() {
    // One object, one save: completion + stamps + first review enrollment.
    const next = awardStamps(
      enrollItems(
        completeLesson(progress, currentLessonId),
        currentItemIds,
        new Date(),
      ),
      lessons,
    )
    saveProgress(next, undefined, getActiveProfileId())
    setProgress(next)
    // Milestone: push to the account in the background when signed in.
    void syncInBackground()
  }

  function goToCard(next: number) {
    const clamped = Math.max(0, Math.min(next, items.length - 1))
    // Forward only when the current phrase was passed.
    if (clamped > cardIndex && !currentPassed) return
    setCardIndex(clamped)
  }

  function markCardPassed(itemId: string) {
    setPassedCards((current) =>
      current.has(itemId) ? current : new Set(current).add(itemId),
    )
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return
    const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current
    touchStartX.current = null
    if (Math.abs(delta) < swipeThresholdPx) return
    goToCard(delta < 0 ? cardIndex + 1 : cardIndex - 1)
  }

  function markDrillAnswered(drillId: string) {
    setAnsweredDrills((current) =>
      current.has(drillId) ? current : new Set(current).add(drillId),
    )
  }

  const sceneStage = (
    <header className="lesson-header lesson-stage" id="scene">
      <p className="lesson-header__label">Mission</p>
      <h2>{lesson.mission}</h2>
      <section className="scene-card" aria-label="Situation">
        <h3>Situation</h3>
        <p>{lesson.scene}</p>
      </section>
      <p className="stage-note">
        {items.length} phrases, {lesson.drills.length} drills and one boss
        fight. Take your time.
      </p>
      <button
        type="button"
        className="btn btn--primary stage-start"
        onClick={() => {
          setSceneStarted(true)
          setStageIndex(1)
        }}
      >
        Start phrases
      </button>
    </header>
  )

  const phrasesStage = (
    <section
      id="phrases"
      className="lesson-stage"
      aria-labelledby="phrases-title"
    >
      <h3 id="phrases-title" className="section-title">
        Phrases
      </h3>
      <p className="stage-note">
        Tap Slow if it feels fast. Say each phrase aloud to unlock the next one.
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

      <div
        className="phrase-deck"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {currentItem && (
          <>
            <div className="phrase-deck__head">
              <div
                className="phrase-progress"
                role="progressbar"
                aria-label="Phrase progress"
                aria-valuemin={1}
                aria-valuemax={items.length}
                aria-valuenow={cardIndex + 1}
              >
                <span
                  className="phrase-progress__fill"
                  style={{
                    width: `${((cardIndex + 1) / items.length) * 100}%`,
                  }}
                />
              </div>
              <p className="phrase-deck__stars" role="status">
                <span aria-hidden="true">
                  {'★'.repeat(passedCards.size)}
                  {'☆'.repeat(Math.max(items.length - passedCards.size, 0))}
                </span>{' '}
                {passedCards.size}/{items.length} passed
              </p>
              <p className="phrase-deck__hint">
                Swipe or use Previous / Next - one phrase at a time.
              </p>
            </div>
            <ol className="phrase-list" aria-label="Phrases">
              <PhraseCard
                key={currentItem.id}
                item={currentItem}
                passed={currentPassed}
                onPassed={() => markCardPassed(currentItem.id)}
              />
            </ol>
            <div className="phrase-deck__controls">
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => goToCard(cardIndex - 1)}
                disabled={cardIndex === 0}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => goToCard(cardIndex + 1)}
                disabled={!currentPassed || cardIndex >= items.length - 1}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )

  const practiceStage = (
    <section
      id="practice"
      className="practice lesson-stage"
      aria-label="Practice"
    >
      <h3>Practice</h3>
      <p className="stage-note">
        Curveball alert: the cashier might say something unexpected.
      </p>
      <p className="stage-note" role="status">
        {answeredDrills.size} of {lesson.drills.length} drills answered
      </p>
      {lesson.drills.map((drill) => (
        <DrillCard
          key={drill.id}
          drill={drill}
          items={getItems(drill.itemIds)}
          pool={items}
          onAnswered={markDrillAnswered}
        />
      ))}
    </section>
  )

  const bossStage = (
    <div id="boss" className="lesson-stage">
      <p className="stage-note boss-note">
        Boss fight: listen, then answer. Two mistakes and you can retry -
        nothing is lost.
      </p>
      <BossFight lesson={lesson} items={items} onPassed={handleBossPassed} />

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
    </div>
  )

  const stages = [sceneStage, phrasesStage, practiceStage, bossStage]

  return (
    <article>
      <nav className="lesson-steps" aria-label="Lesson steps">
        <ol>
          {steps.map((step, index) => {
            const locked = index > maxUnlockedStage
            return (
              <li key={step.id}>
                <button
                  type="button"
                  className={
                    index === stageIndex
                      ? 'is-current'
                      : index < stageIndex
                        ? 'is-passed'
                        : undefined
                  }
                  aria-current={index === stageIndex ? 'step' : undefined}
                  disabled={locked}
                  onClick={() => {
                    if (!locked) setStageIndex(index)
                  }}
                >
                  <span className="lesson-steps__num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="lesson-steps__label">{step.label}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="lesson-module-progress">
        <div
          className="module-progress"
          role="progressbar"
          aria-label={`Module ${moduleMeta.number} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={moduleStats.percent}
        >
          <span
            className="module-progress__fill"
            style={{ width: `${moduleStats.percent}%` }}
          />
        </div>
        <p className="module-progress__text">
          Module {moduleMeta.number} · {moduleStats.done} of {moduleStats.total}{' '}
          missions · {moduleStats.percent}%
        </p>
      </div>

      <DraftNotice />

      <p className="stage-indicator" aria-live="polite">
        Step {stageIndex + 1} of {steps.length} · {steps[stageIndex].label}
      </p>
      {stages[stageIndex]}
      <div className="stage-nav">
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => setStageIndex(Math.max(stageIndex - 1, 0))}
          disabled={stageIndex === 0}
        >
          Previous stage
        </button>
        {stageIndex < steps.length - 1 && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setStageIndex(stageIndex + 1)}
            disabled={!stageComplete[stageIndex]}
          >
            Next stage
          </button>
        )}
      </div>
    </article>
  )
}
