import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RecordButton from '../src/components/RecordButton'
import type { SpeechRecognitionEventLike } from '../src/lib/speech-recognition'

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

function stubRecordingSuccess() {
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
}

class FakeRecognition {
  lang = ''
  continuous = false
  interimResults = false
  maxAlternatives = 1
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  start = vi.fn()
  stop = vi.fn()
  abort = vi.fn()
}

let recognitions: FakeRecognition[] = []

function stubRecognition() {
  recognitions = []
  class TrackingRecognition extends FakeRecognition {
    constructor() {
      super()
      recognitions.push(this)
    }
  }
  Object.defineProperty(window, 'SpeechRecognition', {
    configurable: true,
    value: TrackingRecognition,
  })
  return recognitions
}

function resultEvent(
  transcript: string,
  isFinal = true,
): SpeechRecognitionEventLike {
  const result = Object.assign([{ transcript }], { isFinal })
  return {
    results: Object.assign([result], { length: 1 }),
  } as unknown as SpeechRecognitionEventLike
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
  Object.defineProperty(window, 'SpeechRecognition', {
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

  it('records, stops and offers playback plus a re-record', async () => {
    stubRecordingSuccess()

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(
      await screen.findByLabelText('Your recording of Hallo'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Re-record' }),
    ).toBeInTheDocument()
    expect(stopTrack).toHaveBeenCalled()
  })

  it('scores a final result that arrives after Stop', async () => {
    const instances = stubRecognition()
    stubRecordingSuccess()

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    await waitFor(() => expect(instances).toHaveLength(1))
    expect(instances[0].lang).toBe('nl-NL')
    expect(instances[0].continuous).toBe(true)
    expect(instances[0].start).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    // The browser delivers the final result only after stop().
    act(() => {
      instances[0].onresult?.(resultEvent('Hallo'))
      instances[0].onend?.()
    })

    expect(await screen.findByText('10/10')).toBeInTheDocument()
    expect(screen.getByText(/Heard:/)).toHaveTextContent('Hallo')
    expect(screen.getByText(/Great job/)).toBeInTheDocument()
    expect(instances[0].stop).toHaveBeenCalled()
  })

  it('uses the interim transcript when no final result arrives', async () => {
    const instances = stubRecognition()
    stubRecordingSuccess()

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    await waitFor(() => expect(instances).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    act(() => {
      instances[0].onresult?.(resultEvent('Hallo', false))
      instances[0].onend?.()
    })

    expect(await screen.findByText('10/10')).toBeInTheDocument()
  })

  it('reports an empty result as no Dutch speech', async () => {
    const instances = stubRecognition()
    stubRecordingSuccess()

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    await waitFor(() => expect(instances).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    act(() => {
      instances[0].onresult?.(resultEvent(''))
      instances[0].onend?.()
    })

    expect(
      await screen.findByText(/No Dutch speech was heard/),
    ).toBeInTheDocument()
  })

  it.each([
    ['no-speech', /No Dutch speech was heard/],
    ['network', /could not connect/],
    ['audio-capture', /No microphone was found/],
    ['not-allowed', /needs microphone permission/],
    ['nomatch', /could not match your words/],
  ])(
    'explains the %s recognition error without blocking playback',
    async (error, message) => {
      const instances = stubRecognition()
      stubRecordingSuccess()

      render(<RecordButton text="Hallo" />)
      fireEvent.click(screen.getByRole('button', { name: 'Record' }))
      await waitFor(() => expect(instances).toHaveLength(1))
      act(() => {
        instances[0].onerror?.({ error })
      })
      fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
      act(() => {
        instances[0].onend?.()
      })

      expect(
        await screen.findByLabelText('Your recording of Hallo'),
      ).toBeInTheDocument()
      expect(await screen.findByText(message)).toBeInTheDocument()
    },
  )

  it('replaces the take and the score when re-recording', async () => {
    const instances = stubRecognition()
    stubRecordingSuccess()

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    await waitFor(() => expect(instances).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    act(() => {
      instances[0].onresult?.(resultEvent('Hallo'))
      instances[0].onend?.()
    })
    expect(await screen.findByText('10/10')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Re-record' }))
    await screen.findByRole('button', { name: 'Stop' })
    expect(screen.queryByText('10/10')).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('Your recording of Hallo'),
    ).not.toBeInTheDocument()
    await waitFor(() => expect(instances).toHaveLength(2))

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    act(() => {
      instances[1].onresult?.(resultEvent('Hallo'))
      instances[1].onend?.()
    })
    expect(await screen.findByText('10/10')).toBeInTheDocument()
  })

  it('keeps recording working when the speech check is unsupported', async () => {
    stubRecordingSuccess()

    render(<RecordButton text="Hallo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(
      await screen.findByLabelText('Your recording of Hallo'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Speech check is not available/),
    ).toBeInTheDocument()
  })

  it('offers a self-check fallback and reports it', () => {
    const onResult = vi.fn()
    render(<RecordButton text="Hallo" onResult={onResult} />)

    expect(screen.getByText(/Browser speech unavailable/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'I said it aloud' }))

    expect(onResult).toHaveBeenCalledWith({
      score: null,
      reason: 'self-check',
    })
    expect(screen.getByText(/Self-check saved/)).toBeInTheDocument()
  })

  it('reports a scored result to the lesson', async () => {
    const instances = stubRecognition()
    stubRecordingSuccess()
    const onResult = vi.fn()

    render(<RecordButton text="Hallo" onResult={onResult} />)
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    await waitFor(() => expect(instances).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    act(() => {
      instances[0].onresult?.(resultEvent('Hallo'))
      instances[0].onend?.()
    })

    expect(await screen.findByText('10/10')).toBeInTheDocument()
    expect(onResult).toHaveBeenCalledWith({ score: 10, heard: 'Hallo' })
  })
})
