import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AudioButton from '../src/components/AudioButton'

const speak = vi.fn()

function stubSpeechSynthesis(voices: { lang: string }[]) {
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string
      lang = ''
      voice: unknown = null
      rate = 1
      constructor(text: string) {
        this.text = text
      }
    },
  )
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: { speak, getVoices: () => voices },
  })
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  speak.mockClear()
})

describe('AudioButton', () => {
  it('plays the audio file when it exists', () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined)
    render(<AudioButton src="audio/x.mp3" label="Play" text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Play: Hallo' }))
    expect(play).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('falls back to a Dutch browser voice when the file is missing', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new Error('missing'),
    )
    stubSpeechSynthesis([{ lang: 'nl-NL' }])
    render(<AudioButton src="audio/x.mp3" label="Play" text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Play: Hallo' }))
    await waitFor(() => expect(speak).toHaveBeenCalledTimes(1))
  })

  it('shows a message when no Dutch voice exists', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new Error('missing'),
    )
    stubSpeechSynthesis([{ lang: 'en-US' }])
    render(<AudioButton src="audio/x.mp3" label="Play" text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Play: Hallo' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'No Dutch voice is installed on this device.',
    )
    expect(speak).not.toHaveBeenCalled()
  })

  it('waits for voices that load late (iOS)', async () => {
    const listeners: (() => void)[] = []
    let voices: { lang: string }[] = []
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        text: string
        lang = ''
        voice: unknown = null
        rate = 1
        constructor(text: string) {
          this.text = text
        }
      },
    )
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak,
        getVoices: () => voices,
        addEventListener: (_event: string, listener: () => void) =>
          listeners.push(listener),
        removeEventListener: vi.fn(),
      },
    })
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new Error('missing'),
    )

    render(<AudioButton src="audio/x.mp3" label="Play" text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Play: Hallo' }))
    // No premature "no Dutch voice" message while voices are still loading.
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    voices = [{ lang: 'nl-NL' }]
    await act(async () => {
      for (const listener of listeners) listener()
    })
    expect(speak).toHaveBeenCalledTimes(1)
  })
})
