import { useEffect, useRef, useState } from 'react'
import { scoreSpeech, type SpeechScore } from '../lib/speech-score'
import {
  getSpeechRecognition,
  type SpeechRecognitionLike,
} from '../lib/speech-recognition'
import { MicIcon, StopIcon } from './icons'

type RecordState = 'idle' | 'recording' | 'recorded' | 'denied' | 'unsupported'

export type RecordResult =
  | { score: number; heard: string }
  | {
      score: null
      reason: 'self-check' | 'unavailable' | 'no-speech' | 'error'
    }

export default function RecordButton({
  text,
  onResult,
}: {
  text: string
  onResult?: (result: RecordResult) => void
}) {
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
  const interimRef = useRef('')
  const speechErrorRef = useRef<string | null>(null)
  const recognitionStartedRef = useRef(false)
  const pendingFinalizeRef = useRef(false)
  const finalizedRef = useRef(false)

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
        // event.results holds every result so far; split final from interim.
        let finalText = ''
        let interimText = ''
        for (let index = 0; index < event.results.length; index++) {
          const entry = event.results[index]
          const text = entry[0].transcript
          if (entry.isFinal) finalText += ` ${text}`
          else interimText += ` ${text}`
        }
        if (finalText.trim()) transcriptRef.current = finalText.trim()
        interimRef.current = interimText.trim()
      }
      recognition.onerror = (event) => {
        speechErrorRef.current = event.error
      }
      recognition.onend = () => {
        recognitionRef.current = null
        // The final result often arrives only after stop(): finish now.
        if (pendingFinalizeRef.current) {
          pendingFinalizeRef.current = false
          finalizeSpeechCheck()
        }
      }
      recognition.start()
      recognitionRef.current = recognition
      recognitionStartedRef.current = true
    } catch {
      recognitionRef.current = null
    }
  }

  function finalizeSpeechCheck() {
    if (finalizedRef.current) return
    finalizedRef.current = true

    // Prefer the final transcript, fall back to the last interim one.
    const transcript = (transcriptRef.current || interimRef.current).trim()
    if (transcript) {
      const result = scoreSpeech(text, transcript)
      setSpeech(result)
      setSpeechNote(null)
      onResult?.({ score: result.score, heard: result.heard })
      return
    }

    setSpeech(null)
    const error = speechErrorRef.current
    onResult?.({
      score: null,
      reason: !recognitionStartedRef.current
        ? 'unavailable'
        : error
          ? 'error'
          : 'no-speech',
    })
    if (error === 'not-allowed' || error === 'service-not-allowed') {
      setSpeechNote(
        'Speech check needs microphone permission. Your recording still works.',
      )
    } else if (error === 'no-speech') {
      setSpeechNote(
        'No Dutch speech was heard. Try again a little closer to the microphone.',
      )
    } else if (error === 'audio-capture') {
      setSpeechNote(
        'No microphone was found for the speech check. Your recording still works.',
      )
    } else if (error === 'network') {
      setSpeechNote(
        'The speech check could not connect. Your recording still works.',
      )
    } else if (error === 'aborted') {
      setSpeechNote('Speech check was cancelled. Your recording still works.')
    } else if (error === 'language-not-supported') {
      setSpeechNote(
        'Dutch speech recognition is not supported here. Your recording still works.',
      )
    } else if (error === 'nomatch') {
      setSpeechNote(
        'I could not match your words. Try again a little slower.',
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

  function finalizeWhenRecognitionEnds() {
    if (!recognitionStartedRef.current || !recognitionRef.current) {
      finalizeSpeechCheck()
      return
    }
    // Wait for the trailing onresult/onend, but never hang the UI.
    pendingFinalizeRef.current = true
    window.setTimeout(() => {
      if (pendingFinalizeRef.current) {
        pendingFinalizeRef.current = false
        finalizeSpeechCheck()
      }
    }, 1500)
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
      interimRef.current = ''
      speechErrorRef.current = null
      recognitionStartedRef.current = false
      pendingFinalizeRef.current = false
      finalizedRef.current = false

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
        // Give recognition a moment to deliver its final result.
        finalizeWhenRecognitionEnds()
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
    recorderRef.current?.stop()
    recorderRef.current = null
    const recognition = recognitionRef.current
    if (recognition) {
      try {
        recognition.stop()
      } catch {
        // Recognition is best effort; the recording is unaffected.
      }
    }
  }

  function selfCheck() {
    setSpeech(null)
    setSpeechNote('Self-check saved - nice work saying it aloud.')
    onResult?.({ score: null, reason: 'self-check' })
  }

  const speechSupported = Boolean(getSpeechRecognition())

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
      <button
        type="button"
        className="btn btn--outline record-button__self-check"
        onClick={selfCheck}
      >
        I said it aloud
      </button>
      <span className="record-button__fallback-note">
        {speechSupported
          ? 'Use this if the speech check does not work.'
          : 'Browser speech unavailable - check yourself.'}
      </span>
    </span>
  )
}
