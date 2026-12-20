import { useEffect } from 'react'
import { useHashRoute } from './lib/hash-router'
import HomePage from './components/HomePage'
import AboutPage from './components/AboutPage'
import {
  EmergencyIcon,
  HomeIcon,
  PassportIcon,
  ReviewIcon,
  UserIcon,
} from './components/icons'
import LessonPage from './features/lesson/LessonPage'
import ReviewPage from './features/review/ReviewPage'
import PassportPage from './features/passport/PassportPage'
import EmergencyPage from './features/emergency/EmergencyPage'
import ProfilePage from './features/profile/ProfilePage'
import {
  flushProgressOnHide,
  getCurrentUser,
  hydrateProgress,
} from './lib/sync'

const navItems = [
  { href: '/', label: 'Home', Icon: HomeIcon },
  { href: '/review', label: 'Review', Icon: ReviewIcon },
  { href: '/passport', label: 'Passport', Icon: PassportIcon },
  { href: '/emergency', label: 'Emergency', Icon: EmergencyIcon },
  { href: '/profile', label: 'Profile', Icon: UserIcon },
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
      return param ? <LessonPage key={param} lessonId={param} /> : <NotFoundPage />
    case 'review':
      return <ReviewPage />
    case 'passport':
      return <PassportPage />
    case 'emergency':
      return <EmergencyPage />
    case 'about':
      return <AboutPage />
    case 'profile':
      return <ProfilePage />
    default:
      return <NotFoundPage />
  }
}

/** Restores an optional session once, and flushes unsynced progress on hide. */
function useSessionLifecycle() {
  useEffect(() => {
    void hydrateProgress()
    const flush = () => {
      flushProgressOnHide()
    }
    window.addEventListener('pagehide', flush)
    window.addEventListener('beforeunload', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('beforeunload', flush)
    }
  }, [])
}

export default function App() {
  const route = useHashRoute()
  useSessionLifecycle()
  const user = getCurrentUser()
  const chipName = user?.email ?? 'Guest'
  const initials = (user?.email?.[0] ?? 'G').toUpperCase()

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <a className="app-header__home" href="#/" aria-label="Gezellig Go">
            <img
              className="app-header__logo"
              src={`${import.meta.env.BASE_URL}logo-hd.png`}
              alt="Gezellig Go"
              width={320}
              height={118}
            />
          </a>
        </h1>
        <a
          className="account-chip"
          href="#/profile"
          aria-label={`Account: ${chipName}`}
        >
          <span className="account-chip__avatar" aria-hidden="true">
            {initials}
          </span>
          <span className="account-chip__label" aria-hidden="true">
            {user ? 'Account' : 'Guest'}
          </span>
        </a>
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
