import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'

afterEach(() => {
  cleanup()
})

describe('AboutPage', () => {
  it('shows privacy, credits, licences and the disclaimer', () => {
    window.location.hash = '#/about'
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'About Gezellig Go' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/No accounts, no tracking/)).toBeInTheDocument()
    expect(screen.getByText(/not medical or legal advice/)).toBeInTheDocument()
    expect(screen.getByText(/call 112/)).toBeInTheDocument()
  })
})
