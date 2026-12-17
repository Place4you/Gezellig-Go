import { useRef, useState } from 'react'
import { PlayIcon, SlowIcon } from './icons'

type AudioButtonProps = {
  src: string
  label: string
  text: string
  slow?: boolean
}

function dutchVoice(voices: SpeechSynthesisVoice[]) {
  return (
    voices.find((voice) => voice.lang.toLowerCase() === 'nl-nl') ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith('nl'))
  )
}

/** iOS can return no voices until the `voiceschanged` event fires. */
function waitForVoices(synthesis: SpeechSynthesis): Promise<void> {
  return new Promise((resolve) => {
    if (typeof synthesis.addEventListener !== 'function') {
      resolve()
      return
    }
    let timer = 0
    const done = () => {
      window.clearTimeout(timer)
      synthesis.removeEventListener?.('voiceschanged', done)
      resolve()
    }
    timer = window.setTimeout(done, 1000)
    synthesis.addEventListener('voiceschanged', done)
  })
}

export default function AudioButton({
  src,
  label,
  text,
  slow = false,
}: AudioButtonProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function speakFallback() {
    if (
      typeof SpeechSynthesisUtterance === 'undefined' ||
      !window.speechSynthesis
    ) {
      setMessage('Audio is not available on this device.')
      return
    }

    const synthesis = window.speechSynthesis
    let voices = synthesis.getVoices()
    if (voices.length === 0) {
      await waitForVoices(synthesis)
      voices = synthesis.getVoices()
    }

    const voice = dutchVoice(voices)
    if (!voice) {
      setMessage('No Dutch voice is installed on this device.')
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'nl-NL'
    utterance.voice = voice
    utterance.rate = slow ? 0.7 : 1
    try {
      synthesis.speak(utterance)
    } catch {
      setMessage('Audio could not be played on this device.')
    }
  }

  function play() {
    setMessage(null)
    const audio = audioRef.current
    if (!audio) {
      void speakFallback()
      return
    }
    try {
      audio.currentTime = 0
      const result = audio.play()
      if (result) {
        void result.catch(() => {
          void speakFallback()
        })
      }
    } catch {
      void speakFallback()
    }
  }

  return (
    <span className="audio-button">
      <button
        type="button"
        className={
          slow
            ? 'btn btn--outline audio-button__btn'
            : 'btn btn--primary audio-button__btn'
        }
        onClick={play}
        aria-label={`${label}: ${text}`}
      >
        {slow ? <SlowIcon /> : <PlayIcon />}
        <span>{label}</span>
      </button>
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}${src}`}
        preload="none"
      />
      {message && (
        <span role="status" className="audio-button__message">
          {message}
        </span>
      )}
    </span>
  )
}
