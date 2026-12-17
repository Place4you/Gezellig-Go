import { useState } from 'react'
import DraftNotice from '../../components/DraftNotice'
import PhraseCard from '../../components/PhraseCard'
import { getItems, getLesson, lessons } from '../../lib/content'
import { awardStamps } from '../../lib/passport'
import { completeLesson, loadProgress, saveProgress } from '../../lib/progress'
import { enrollItems } from '../../lib/review'
import BossFight from './BossFight'
import DrillCard from './DrillCard'

export default function LessonPage({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId)
  const [progress, setProgress] = useState(() => loadProgress())

  if (!lesson) {
    return (
      <section>
        <h2>Lesson not found</h2>
        <p>This lesson does not exist (yet).</p>
      </section>
    )
  }

  const items = getItems(lesson.itemIds)
  const currentLessonId = lesson.id
  const currentItemIds = items.map((item) => item.id)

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

  return (
    <article>
      <header className="lesson-header">
        <p className="lesson-header__label">Mission</p>
        <h2>{lesson.mission}</h2>
      </header>
      <DraftNotice />
      <ol className="phrase-list" aria-label="Phrases">
        {items.map((item) => (
          <PhraseCard key={item.id} item={item} />
        ))}
      </ol>
      <section className="practice" aria-label="Practice">
        <h3>Practice</h3>
        {lesson.drills.map((drill) => (
          <DrillCard
            key={drill.id}
            drill={drill}
            items={getItems(drill.itemIds)}
            pool={items}
          />
        ))}
      </section>
      <BossFight lesson={lesson} items={items} onPassed={handleBossPassed} />
      {progress.completedLessons.includes(lesson.id) && (
        <p className="lesson-complete" role="status">
          Lesson complete. Your stamp is in the passport.
        </p>
      )}
    </article>
  )
}
