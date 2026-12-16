export type OrderedToken = {
  word: string
  position: number
}

/** Lowercases, drops punctuation and collapses spaces before comparing. */
export function normalizeAnswer(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.,!?;:'"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function splitWords(sentence: string): string[] {
  return sentence.split(/\s+/).filter((word) => word.length > 0)
}

/** Correct answer plus unique distractors, alphabetically sorted. */
export function buildOptions(
  correct: string,
  pool: string[],
  count = 3,
): string[] {
  const distractors = [...new Set(pool)]
    .filter((option) => option !== correct)
    .slice(0, Math.max(0, count - 1))
  return [correct, ...distractors].sort((a, b) => a.localeCompare(b))
}

/** Deterministic shuffle so the same drill looks the same on every render. */
export function shuffleTokens(
  tokens: OrderedToken[],
  seed: string,
): OrderedToken[] {
  let hash = 7
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) % 2147483647
  }
  const result = [...tokens]
  for (let i = result.length - 1; i > 0; i--) {
    hash = (hash * 48271) % 2147483647
    const j = hash % (i + 1)
    const swap = result[i]
    result[i] = result[j]
    result[j] = swap
  }
  return result
}
