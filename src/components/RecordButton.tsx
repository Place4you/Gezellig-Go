import { useEffect, useRef, useState } from 'react'

type RecordState = 'idle' | 'recording' | 'recorded' | 'denied' | 'unsupported'

export default function RecordButton({ text }: { text: string }) {
  const [state, setState] = useState<RecordState>('idle')
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const urlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  async function startRecording() {
    if (
      typeof MediaRecorder === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setState('unsupported')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = URL.createObjectURL(blob)
        setRecordingUrl(urlRef.current)
        setState('recorded')
        stream.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }

      recorder.start()
      recorderRef.current = recorder
      setState('recording')
    } catch {
      setState('denied')
    }
  }

  function stopRecording() {
    recorderRef.current?.stop()
    recorderRef.current = null
  }

  return (
    <span className="record-button">
      {state === 'recording' ? (
        <button type="button" onClick={stopRecording}>
          Stop
        </button>
      ) : (
        <button type="button" onClick={() => void startRecording()}>
          {state === 'recorded' ? 'Record again' : 'Record'}
        </button>
      )}
      {recordingUrl && (
        <audio
          controls
          src={recordingUrl}
          aria-label={`Your recording of ${text}`}
        />
      )}
      {state === 'denied' && (
        <span role="status">
          Microphone is off. You can still read the phrase aloud.
        </span>
      )}
      {state === 'unsupported' && (
        <span role="status">Recording is not available on this device.</span>
      )}
    </span>
  )
}
