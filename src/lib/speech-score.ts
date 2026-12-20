export type SpeechScore = {
  /** 0-10 total: word match (6) + completeness (2) + attempt credit (2). */
  score: number
  wordScore: number
  completeness: number
  attempt: number
  matchedWords: number
  totalWords: number
  /** What the browser heard, trimmed. */
  heard: string
  /** One short, encouraging line. */
  tip: string
}

const punctuation = /[.,!?;:'"¿¡…]/g

export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
    .replace(punctuation, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function words(text: string): string[] {
  const normalized = normalizeSpeech(text)
  return normalized ? normalized.split(' ') : []
}

/**
 * Scores a spoken attempt at a Dutch phrase.
 * - word match: matched target words out of 6
 * - completeness: how close the spoken length is to the target (2/1/0)
 * - attempt credit: 2 when anything was heard at all
 */
export function scoreSpeech(target: string, transcript: string): SpeechScore {
  const targetWords = words(target)
  const heardWords = words(transcript)
  const heard = transcript.trim()

  const remaining = new Map<string, number>()
  for (const word of heardWords) {
    remaining.set(word, (remaining.get(word) ?? 0) + 1)
  }

  let matchedWords = 0
  let firstMissed: string | undefined
  for (const word of targetWords) {
    const left = remaining.get(word) ?? 0
    if (left > 0) {
      matchedWords += 1
      remaining.set(word, left - 1)
    } else if (!firstMissed) {
      firstMissed = word
    }
  }

  const wordScore =
    targetWords.length === 0
      ? 0
      : Math.round((matchedWords / targetWords.length) * 6)
  const lengthDiff = Math.abs(heardWords.length - targetWords.length)
  const completeness =
    heardWords.length === 0 || matchedWords === 0
      ? 0
      : lengthDiff <= 1
        ? 2
        : lengthDiff <= 3
          ? 1
          : 0
  const attempt = heardWords.length > 0 ? 2 : 0
  const score = Math.min(10, wordScore + completeness + attempt)

  return {
    score,
    wordScore,
    completeness,
    attempt,
    matchedWords,
    totalWords: targetWords.length,
    heard,
    tip: buildTip({
      score,
      matchedWords,
      targetWords,
      heardWords,
      firstMissed,
      target,
    }),
  }
}

/**
 * Pass rule for one phrase: strictly more than 6 out of 10.
 * Scores are whole numbers (0-10), so 7, 8, 9 and 10 pass; 6 does not.
 * This is the single place the threshold lives.
 */
export function speechPasses(score: number): boolean {
  return Number.isFinite(score) && score > 6
}

function buildTip({
  score,
  matchedWords,
  targetWords,
  heardWords,
  firstMissed,
  target,
}: {
  score: number
  matchedWords: number
  targetWords: string[]
  heardWords: string[]
  firstMissed?: string
  target: string
}): string {
  if (heardWords.length === 0) {
    return 'I did not hear anything - try again a little closer to the microphone.'
  }
  if (matchedWords === targetWords.length && score >= 9) {
    return 'Great job - that sounded clear!'
  }
  if (matchedWords === 0) {
    return `I heard different words - try saying "${target}" slowly.`
  }
  if (firstMissed) {
    return `Almost - check the word "${firstMissed}" and say the phrase once more slowly.`
  }
  if (heardWords.length > targetWords.length) {
    return 'You said every word - now keep it to just the phrase, without extra words.'
  }
  if (score >= 7) {
    return 'Good try - repeat it once more to make it smoother.'
  }
  return 'Take a breath and say it slowly, word by word.'
}
