import { useEffect, useRef, useState } from 'react'
import { scoreSpeech, type SpeechScore } from '../lib/speech-score'
import {
  getSpeechRecognition,
  type SpeechRecognitionLike,
} from '../lib/speech-recognition'
import { MicIcon, StopIcon } from './icons'

type RecordState = 'idle' | 'recording' | 'recorded' | 'denied' | 'unsupported'

export default function RecordButton({ text }: { text: string }) {
  const [state, setState] = useState<RecordState>('idle')
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null)
  const [speech, setSpeech] = useState<SpeechScore | null>(null)
  const [speechNote, setSpeechNote] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const urlRef = useRef<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const transcriptRef = useRef('')
  const speechErrorRef = useRef<string | null>(null)
  const recognitionStartedRef = useRef(false)

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      try {
        recognitionRef.current?.abort()
      } catch {
        // Recognition is best effort; never block cleanup.
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  function stopRecognition() {
    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (!recognition) return
    try {
      recognition.stop()
    } catch {
      // Recognition is best effort; the recording is unaffected.
    }
  }

  function startRecognition() {
    const Recognition = getSpeechRecognition()
    if (!Recognition) return
    try {
      const recognition = new Recognition()
      recognition.lang = 'nl-NL'
      recognition.continuous = true
      recognition.interimResults = true
      recognition.maxAlternatives = 1
      recognition.onresult = (event) => {
        let result = ''
        for (let index = 0; index < event.results.length; index++) {
          const entry = event.results[index]
          if (entry.isFinal) result += ` ${entry[0].transcript}`
        }
        if (result.trim()) transcriptRef.current = result.trim()
      }
      recognition.onerror = (event) => {
        speechErrorRef.current = event.error
      }
      recognition.onend = () => {
        recognitionRef.current = null
      }
      recognition.start()
      recognitionRef.current = recognition
      recognitionStartedRef.current = true
    } catch {
      recognitionRef.current = null
    }
  }

  function finalizeSpeechCheck() {
    const transcript = transcriptRef.current.trim()
    if (transcript) {
      setSpeech(scoreSpeech(text, transcript))
      setSpeechNote(null)
      return
    }

    setSpeech(null)
    const error = speechErrorRef.current
    if (error === 'not-allowed' || error === 'service-not-allowed') {
      setSpeechNote(
        'Speech check needs microphone permission. Your recording still works.',
      )
    } else if (error) {
      setSpeechNote(
        'Speech check is unavailable right now. Your recording still works.',
      )
    } else if (recognitionStartedRef.current) {
      setSpeechNote(
        'No Dutch speech was heard. Try again a little closer to the microphone.',
      )
    } else {
      setSpeechNote(
        'Speech check is not available in this browser. Listen to your recording instead.',
      )
    }
  }

  async function startRecording() {
    if (
      typeof MediaRecorder === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setState('unsupported')
      return
    }

    try {
      // A new take replaces the previous one, including its score.
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = null
      }
      setRecordingUrl(null)
      setSpeech(null)
      setSpeechNote(null)
      transcriptRef.current = ''
      speechErrorRef.current = null
      recognitionStartedRef.current = false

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
        finalizeSpeechCheck()
      }

      recorder.start()
      recorderRef.current = recorder
      setState('recording')
      startRecognition()
    } catch {
      setState('denied')
    }
  }

  function stopRecording() {
    stopRecognition()
    recorderRef.current?.stop()
    recorderRef.current = null
  }

  return (
    <span className="record-button">
      {state === 'recording' ? (
        <button
          type="button"
          className="btn btn--record is-recording"
          onClick={stopRecording}
        >
          <StopIcon />
          <span>Stop</span>
          <span className="record-button__pulse" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          className="btn btn--record"
          onClick={() => void startRecording()}
        >
          <MicIcon />
          <span>{state === 'recorded' ? 'Re-record' : 'Record'}</span>
        </button>
      )}
      {recordingUrl && (
        <audio
          controls
          src={recordingUrl}
          aria-label={`Your recording of ${text}`}
        />
      )}
      {speech && (
        <span className="speech-check" role="status">
          <span className="speech-check__score">
            Speech check <strong>{speech.score}/10</strong>
          </span>
          <span className="speech-check__heard">
            Heard: &ldquo;{speech.heard}&rdquo;
          </span>
          <span className="speech-check__tip">{speech.tip}</span>
        </span>
      )}
      {speechNote && (
        <span className="speech-check__note" role="status">
          {speechNote}
        </span>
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
