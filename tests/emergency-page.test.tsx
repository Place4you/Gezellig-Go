import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import { items } from '../src/lib/content'

afterEach(() => {
  cleanup()
})

describe('EmergencyPage', () => {
  it('shows the 112 call link', () => {
    window.location.hash = '#/emergency'
    render(<App />)
    expect(screen.getByRole('link', { name: 'Call 112' })).toHaveAttribute(
      'href',
      'tel:112',
    )
  })

  it('lists every must-know phrase and nothing else', () => {
    window.location.hash = '#/emergency'
    render(<App />)
    const list = within(
      screen.getByRole('list', { name: 'Must-know phrases' }),
    )
    const critical = items.filter((item) => item.critical)
    expect(list.getAllByRole('listitem')).toHaveLength(critical.length)
    expect(
      list.getByText('Kunt u dat herhalen, alstublieft?'),
    ).toBeInTheDocument()
    expect(list.queryByText('Mag ik u iets vragen?')).not.toBeInTheDocument()
  })
})
