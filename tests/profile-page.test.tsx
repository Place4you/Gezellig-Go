import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { setActiveProfileId } from '../src/lib/profile'
import ProfilePage from '../src/features/profile/ProfilePage'

type MockReply = { status: number; body?: unknown }

function mockFetch(
  handler: (url: string, init?: RequestInit) => MockReply,
) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const reply = handler(String(input), init)
      return {
        ok: reply.status >= 200 && reply.status < 300,
        status: reply.status,
        json: async () => reply.body,
      } as Response
    }),
  )
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
  window.location.hash = ''
  setActiveProfileId('guest')
})

describe('ProfilePage fallbacks', () => {
  it('stays local-only when sync is not configured', async () => {
    setActiveProfileId('user:u1')
    mockFetch(() => ({ status: 503 }))
    render(<ProfilePage />)
    expect(
      await screen.findByText(
        'Local only · sync is not configured on this deployment',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  it('reports offline without losing the guest UI', async () => {
    setActiveProfileId('user:u1')
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    render(<ProfilePage />)
    expect(
      await screen.findByText('Offline · saved on this device'),
    ).toBeInTheDocument()
  })

  it('starts as a guest without any network call', async () => {
    mockFetch(() => ({ status: 500 }))
    render(<ProfilePage />)
    expect(
      await screen.findByText('Guest · progress saved on this device'),
    ).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows a signed-in profile when a session exists', async () => {
    setActiveProfileId('user:u1')
    mockFetch(() => ({
      status: 200,
      body: { user: { id: 'u1', email: 'learner@example.com' } },
    }))
    render(<ProfilePage />)
    expect(await screen.findByText('learner@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sync now' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('shows a generic error when login fails', async () => {
    mockFetch(() => ({
      status: 401,
      body: { error: 'Email or password is incorrect.' },
    }))
    render(<ProfilePage />)
    await screen.findByText('Guest · progress saved on this device')

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'learner@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email or password is incorrect.',
    )
  })

  it('never gates the emergency sheet behind an account session', async () => {
    setActiveProfileId('user:u1')
    mockFetch(() => {
      throw new TypeError('Failed to fetch')
    })
    window.location.hash = '#/emergency'
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Emergency' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Call 112/ })).toHaveAttribute(
      'href',
      'tel:112',
    )
  })
})
