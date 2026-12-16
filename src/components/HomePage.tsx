import { lessons } from '../lib/content'

export default function HomePage() {
  return (
    <section>
      <h2>Welcome!</h2>
      <p>Survival Dutch, one mission at a time.</p>
      <ul className="lesson-list">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <a href={`#/lesson/${lesson.id}`}>
              <span className="lesson-list__mission">{lesson.mission}</span>
              <span className="lesson-list__id">{lesson.id}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="home-about">
        <a href="#/about">About this app</a>
      </p>
    </section>
  )
}
