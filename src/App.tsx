import { useHashRoute } from './lib/hash-router'
import HomePage from './components/HomePage'
import AboutPage from './components/AboutPage'
import LessonPage from './features/lesson/LessonPage'
import ReviewPage from './features/review/ReviewPage'
import PassportPage from './features/passport/PassportPage'
import EmergencyPage from './features/emergency/EmergencyPage'

const navItems = [
  { href: '/', label: 'Home' },
  { href: '/review', label: 'Review' },
  { href: '/passport', label: 'Passport' },
  { href: '/emergency', label: 'Emergency' },
] as const

function NotFoundPage() {
  return (
    <section>
      <h2>Page not found</h2>
      <p>Use the menu below to get back.</p>
    </section>
  )
}

function CurrentPage({ segments }: { segments: string[] }) {
  const [section, param] = segments
  switch (section) {
    case undefined:
      return <HomePage />
    case 'lesson':
      return param ? <LessonPage lessonId={param} /> : <NotFoundPage />
    case 'review':
      return <ReviewPage />
    case 'passport':
      return <PassportPage />
    case 'emergency':
      return <EmergencyPage />
    case 'about':
      return <AboutPage />
    default:
      return <NotFoundPage />
  }
}

export default function App() {
  const route = useHashRoute()

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gezellig Go</h1>
      </header>
      <main>
        <CurrentPage segments={route.segments} />
      </main>
      <nav className="bottom-nav" aria-label="Main">
        {navItems.map((item) => (
          <a
            key={item.href}
            href={`#${item.href}`}
            aria-current={route.path === item.href ? 'page' : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  )
}
