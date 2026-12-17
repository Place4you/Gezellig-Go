import { useHashRoute } from './lib/hash-router'
import HomePage from './components/HomePage'
import AboutPage from './components/AboutPage'
import {
  EmergencyIcon,
  HomeIcon,
  PassportIcon,
  ReviewIcon,
} from './components/icons'
import LessonPage from './features/lesson/LessonPage'
import ReviewPage from './features/review/ReviewPage'
import PassportPage from './features/passport/PassportPage'
import EmergencyPage from './features/emergency/EmergencyPage'

const navItems = [
  { href: '/', label: 'Home', Icon: HomeIcon },
  { href: '/review', label: 'Review', Icon: ReviewIcon },
  { href: '/passport', label: 'Passport', Icon: PassportIcon },
  { href: '/emergency', label: 'Emergency', Icon: EmergencyIcon },
] as const

function NotFoundPage() {
  return (
    <section className="friendly-state">
      <h2>Page not found</h2>
      <p>That page does not exist. Nothing is lost - pick a place to go.</p>
      <a className="btn btn--outline" href="#/">
        Back home
      </a>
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
        <h1>
          <img
            className="app-header__logo"
            src={`${import.meta.env.BASE_URL}logo-hd.png`}
            alt="Gezellig Go"
            width={320}
            height={118}
          />
        </h1>
      </header>
      <main>
        <CurrentPage segments={route.segments} />
      </main>
      <nav className="bottom-nav" aria-label="Main">
        <div className="bottom-nav__inner">
          {navItems.map((item) => {
            const Icon = item.Icon
            return (
              <a
                key={item.href}
                href={`#${item.href}`}
                aria-current={route.path === item.href ? 'page' : undefined}
              >
                <span className="nav-icon">
                  <Icon />
                </span>
                <span className="nav-label">{item.label}</span>
              </a>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
