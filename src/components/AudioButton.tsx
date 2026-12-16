import { useRef, useState } from 'react'

type AudioButtonProps = {
  src: string
  label: string
  text: string
  slow?: boolean
}

export default function AudioButton({
  src,
  label,
  text,
  slow = false,
}: AudioButtonProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  function speakFallback() {
    if (
      typeof SpeechSynthesisUtterance === 'undefined' ||
      !window.speechSynthesis
    ) {
      setMessage('Audio is not available on this device.')
      return
    }

    const dutchVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith('nl'))

    if (!dutchVoice) {
      setMessage('No Dutch voice is installed on this device.')
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'nl-NL'
    utterance.voice = dutchVoice
    utterance.rate = slow ? 0.7 : 1
    window.speechSynthesis.speak(utterance)
  }

  function play() {
    setMessage(null)
    const audio = audioRef.current
    if (!audio) {
      speakFallback()
      return
    }
    try {
      audio.currentTime = 0
      const result = audio.play()
      if (result) void result.catch(speakFallback)
    } catch {
      speakFallback()
    }
  }

  return (
    <span className="audio-button">
      <button type="button" onClick={play} aria-label={`${label}: ${text}`}>
        {label}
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
