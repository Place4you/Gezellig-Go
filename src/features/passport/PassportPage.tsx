import { lessons } from '../../lib/content'
import { getModuleMeta } from '../../lib/modules'
import {
  earnedStampIds,
  lessonStampId,
  moduleStampId,
} from '../../lib/passport'
import { loadProgress } from '../../lib/progress'
import { getActiveProfileId } from '../../lib/profile'
import { StarIcon } from '../../components/icons'

export default function PassportPage() {
  const progress = loadProgress(undefined, getActiveProfileId())
  const earned = new Set(earnedStampIds(progress, lessons))
  const moduleIds = [...new Set(lessons.map((lesson) => lesson.moduleId))]

  return (
    <section>
      <h2>Passport</h2>
      <p className="passport__summary">
        {progress.completedLessons.length} of {lessons.length} lessons
        completed.
      </p>
      {progress.completedLessons.length === 0 && (
        <p className="empty-hint">
          Your first stamp is waiting. Finish a mission and it lands here.
        </p>
      )}
      <ul className="stamp-grid" aria-label="Stamps">
        {lessons.map((lesson) => {
          const isEarned = earned.has(lessonStampId(lesson.id))
          const label = lesson.mission.replace(/\.$/, '')
          return (
            <li
              key={lesson.id}
              className={isEarned ? 'stamp is-earned' : 'stamp'}
              aria-label={`${label}: ${isEarned ? 'earned' : 'locked'}`}
            >
              <span className="stamp__ring" aria-hidden="true">
                <StarIcon />
              </span>
              <span className="stamp__label">{label}</span>
            </li>
          )
        })}
        {moduleIds.map((moduleId) => {
          const isEarned = earned.has(moduleStampId(moduleId))
          const meta = getModuleMeta(moduleId)
          const title = `Module ${meta.number}: ${meta.title}`
          return (
            <li
              key={moduleId}
              className={
                isEarned
                  ? 'stamp stamp--module is-earned'
                  : 'stamp stamp--module'
              }
              aria-label={`${title}: ${isEarned ? 'earned' : 'locked'}`}
            >
              <span
                className="stamp__ring stamp__ring--module"
                aria-hidden="true"
              >
                <StarIcon />
              </span>
              <span className="stamp__label">{title}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
