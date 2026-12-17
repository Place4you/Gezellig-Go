import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App'
import DraftNotice from '../src/components/DraftNotice'

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

describe('DraftNotice', () => {
  it('tells learners that the Dutch content is still under native review', () => {
    render(<DraftNotice />)
    expect(screen.getByRole('note')).toHaveTextContent(/native speakers/i)
  })

  it('appears on lesson and emergency pages', () => {
    window.location.hash = '#/lesson/m3-l1'
    const lessonView = render(<App />)
    expect(screen.getAllByRole('note')).toHaveLength(1)
    lessonView.unmount()

    window.location.hash = '#/emergency'
    render(<App />)
    expect(screen.getAllByRole('note')).toHaveLength(1)
  })
})
