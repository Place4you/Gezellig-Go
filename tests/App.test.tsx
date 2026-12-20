import {
  cleanup,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { setEntryChoice } from '../src/lib/profile'

beforeEach(() => {
  window.location.hash = ''
  window.localStorage.clear()
  setEntryChoice('guest')
})

afterEach(() => {
  cleanup()
})

describe('App', () => {
  it('shows the app name and home page by default', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Gezellig Go' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Welcome!' })).toBeInTheDocument()
  })

  it('routes to a lesson from the hash', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    expect(
      screen.getByRole('heading', {
        name: 'Find what you need in the supermarket.',
      }),
    ).toBeInTheDocument()
  })

  it('routes to the emergency page', () => {
    window.location.hash = '#/emergency'
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Emergency' }),
    ).toBeInTheDocument()
  })

  it('links the header logo to the home page', () => {
    window.location.hash = '#/lesson/m3-l1'
    render(<App />)
    const logoLink = screen.getByRole('link', { name: 'Gezellig Go' })
    expect(logoLink).toHaveAttribute('href', '#/')
    expect(
      screen.getByRole('heading', { name: 'Gezellig Go' }),
    ).toBeInTheDocument()
  })

  it('offers a profile entry in the main navigation', () => {
    render(<App />)
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(nav.getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '#/profile',
    )
  })

  it('shows a guest account chip that opens the profile', () => {
    render(<App />)
    expect(screen.getByRole('link', { name: 'Account: Guest' })).toHaveAttribute(
      'href',
      '#/profile',
    )
  })

  it('marks the active nav item', () => {
    window.location.hash = '#/review'
    render(<App />)
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows not found for an unknown route', () => {
    window.location.hash = '#/nope'
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
  })
})
