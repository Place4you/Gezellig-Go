import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RecordButton from '../src/components/RecordButton'

const stopTrack = vi.fn()

class FakeMediaRecorder {
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  mimeType = 'audio/webm'
  stream: MediaStream

  constructor(stream: MediaStream) {
    this.stream = stream
  }

  start() {}

  stop() {
    this.ondataavailable?.({ data: new Blob(['x']) })
    this.onstop?.()
  }
}

function stubMediaDevices(getUserMedia: () => Promise<MediaStream>) {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  })
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  stopTrack.mockClear()
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: undefined,
  })
})

describe('RecordButton', () => {
  it('shows a friendly message when the microphone is denied', async () => {
    stubMediaDevices(() => Promise.reject(new Error('denied')))
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Microphone is off.',
    )
  })

  it('shows a message when recording is not supported', async () => {
    stubMediaDevices(() =>
      Promise.resolve({ getTracks: () => [] } as unknown as MediaStream),
    )
    vi.stubGlobal('MediaRecorder', undefined)
    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Recording is not available on this device.',
    )
  })

  it('records, stops and offers playback plus a retry', async () => {
    stubMediaDevices(() =>
      Promise.resolve({
        getTracks: () => [{ stop: stopTrack }],
      } as unknown as MediaStream),
    )
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: () => 'blob:test',
      revokeObjectURL: vi.fn(),
    })

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(
      await screen.findByLabelText('Your recording of Hallo'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Record again' }),
    ).toBeInTheDocument()
    expect(stopTrack).toHaveBeenCalled()
  })
})
