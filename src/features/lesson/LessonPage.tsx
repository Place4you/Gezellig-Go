import PhraseCard from '../../components/PhraseCard'
import { getItems, getLesson } from '../../lib/content'
import BossFight from './BossFight'
import DrillCard from './DrillCard'

export default function LessonPage({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId)

  if (!lesson) {
    return (
      <section>
        <h2>Lesson not found</h2>
        <p>This lesson does not exist (yet).</p>
      </section>
    )
  }

  const items = getItems(lesson.itemIds)

  return (
    <article>
      <header className="lesson-header">
        <p className="lesson-header__label">Mission</p>
        <h2>{lesson.mission}</h2>
      </header>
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
      <BossFight lesson={lesson} items={items} />
    </article>
  )
}
