import { getItems, lessons } from '../lib/content'
import { getModuleMeta } from '../lib/modules'
import { loadProgress } from '../lib/progress'
import { ArrowRightIcon, CheckIcon, InfoIcon } from './icons'

export default function HomePage() {
  const progress = loadProgress()
  const completed = new Set(progress.completedLessons)
  const moduleIds = [...new Set(lessons.map((lesson) => lesson.moduleId))]

  return (
    <section>
      <h2>Welcome!</h2>
      <p>Survival Dutch, one mission at a time.</p>

      {moduleIds.map((moduleId) => {
        const meta = getModuleMeta(moduleId)
        const moduleLessons = lessons.filter(
          (lesson) => lesson.moduleId === moduleId,
        )
        const done = moduleLessons.filter((lesson) =>
          completed.has(lesson.id),
        ).length
        const percent = Math.round((done / moduleLessons.length) * 100)

        return (
          <section
            key={moduleId}
            className="module-card"
            aria-labelledby={`${moduleId}-title`}
          >
            <div className="module-card__head">
              <div>
                <p className="module-card__eyebrow">Module {meta.number}</p>
                <h3 id={`${moduleId}-title`} className="module-card__title">
                  {meta.theme}
                </h3>
              </div>
              <span className="module-card__count" aria-hidden="true">
                {done}/{moduleLessons.length}
              </span>
            </div>
            <div
              className="module-card__bar"
              role="progressbar"
              aria-label={`Module ${meta.number} progress`}
              aria-valuemin={0}
              aria-valuemax={moduleLessons.length}
              aria-valuenow={done}
            >
              <span
                className="module-card__bar-fill"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="module-card__summary">
              {done} of {moduleLessons.length} completed
            </p>
          </section>
        )
      })}

      <ul className="lesson-list" aria-label="Missions">
        {lessons.map((lesson) => {
          const isDone = completed.has(lesson.id)
          const phraseCount = getItems(lesson.itemIds).length
          return (
            <li key={lesson.id}>
              <a
                className={isDone ? 'lesson-card is-done' : 'lesson-card'}
                href={`#/lesson/${lesson.id}`}
                aria-label={`${lesson.mission} ${phraseCount} phrases${
                  isDone ? ', completed' : ''
                }`}
              >
                <span className="lesson-card__body">
                  <span className="lesson-card__mission">{lesson.mission}</span>
                  <span className="lesson-card__meta">
                    {phraseCount} phrases{isDone ? ' · completed' : ''}
                  </span>
                </span>
                <span className="lesson-card__status" aria-hidden="true">
                  {isDone ? <CheckIcon /> : <ArrowRightIcon />}
                </span>
              </a>
            </li>
          )
        })}
      </ul>

      <p className="home-about">
        <a className="about-link" href="#/about">
          <InfoIcon />
          About this app
        </a>
      </p>
    </section>
  )
}
