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
    expect(screen.getByText(/No tracking, no ads/)).toBeInTheDocument()
    expect(screen.getByText(/syncs over HTTPS/)).toBeInTheDocument()
    expect(
      screen.getByText(/speech service may process your audio outside this device/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Voice recordings never leave your device/),
    ).toBeInTheDocument()
    expect(screen.getByText(/not medical or legal advice/)).toBeInTheDocument()
    expect(screen.getByText(/call 112/)).toBeInTheDocument()
  })
})
