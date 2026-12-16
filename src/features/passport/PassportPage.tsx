import { lessons } from '../../lib/content'
import {
  earnedStampIds,
  lessonStampId,
  moduleStampId,
} from '../../lib/passport'
import { loadProgress } from '../../lib/progress'

export default function PassportPage() {
  const progress = loadProgress()
  const earned = new Set(earnedStampIds(progress, lessons))
  const moduleIds = [...new Set(lessons.map((lesson) => lesson.moduleId))]

  return (
    <section>
      <h2>Passport</h2>
      <p>
        {progress.completedLessons.length} of {lessons.length} lessons
        completed.
      </p>
      <ul className="stamp-grid" aria-label="Stamps">
        {lessons.map((lesson) => {
          const isEarned = earned.has(lessonStampId(lesson.id))
          return (
            <li
              key={lesson.id}
              className={isEarned ? 'stamp is-earned' : 'stamp'}
              aria-label={`${lesson.mission}: ${isEarned ? 'earned' : 'locked'}`}
            >
              <span className="stamp__icon" aria-hidden="true">
                {isEarned ? '★' : '☆'}
              </span>
              <span>{lesson.mission}</span>
            </li>
          )
        })}
        {moduleIds.map((moduleId) => {
          const isEarned = earned.has(moduleStampId(moduleId))
          return (
            <li
              key={moduleId}
              className={
                isEarned
                  ? 'stamp stamp--module is-earned'
                  : 'stamp stamp--module'
              }
              aria-label={`${moduleId} module stamp: ${
                isEarned ? 'earned' : 'locked'
              }`}
            >
              <span className="stamp__icon" aria-hidden="true">
                {isEarned ? '★' : '☆'}
              </span>
              <span>{moduleId} complete</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
