export type SpeechRecognitionAlternativeLike = { transcript: string }

export type SpeechRecognitionResultLike = {
  isFinal: boolean
  length: number
  [index: number]: SpeechRecognitionAlternativeLike
}

export type SpeechRecognitionEventLike = {
  results: { length: number; [index: number]: SpeechRecognitionResultLike }
}

export type SpeechRecognitionErrorLike = { error: string }

export type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onend: (() => void) | null
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

/** The web speech recognition API is vendor-prefixed in Chromium. */
export function getSpeechRecognition():
  | SpeechRecognitionConstructor
  | undefined {
  if (typeof window === 'undefined') return undefined
  const candidate = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition
}
