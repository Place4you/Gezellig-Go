import { describe, expect, it } from 'vitest'
import {
  buildOptions,
  normalizeAnswer,
  shuffleTokens,
  splitWords,
} from '../src/features/lesson/drills'

describe('drill helpers', () => {
  it('normalizes case, punctuation and spaces', () => {
    expect(normalizeAnswer('  Could I have a bag? ')).toBe('could i have a bag')
    expect(normalizeAnswer('Dank   u wel!')).toBe('dank u wel')
  })

  it('splits a sentence into words', () => {
    expect(splitWords('Mag ik een tasje?')).toEqual([
      'Mag',
      'ik',
      'een',
      'tasje?',
    ])
  })

  it('builds options with the correct answer and unique distractors', () => {
    const options = buildOptions('b', ['a', 'b', 'b', 'c', 'd'])
    expect(options).toContain('b')
    expect(new Set(options).size).toBe(options.length)
    expect(options).toHaveLength(3)
    expect(options).not.toContain('d')
  })

  it('shuffles deterministically for the same seed', () => {
    const tokens = [
      { word: 'a', position: 0 },
      { word: 'b', position: 1 },
      { word: 'c', position: 2 },
      { word: 'd', position: 3 },
    ]
    const first = shuffleTokens(tokens, 'seed')
    const second = shuffleTokens(tokens, 'seed')
    expect(first).toEqual(second)
    expect(first.map((token) => token.word).sort()).toEqual(['a', 'b', 'c', 'd'])
  })
})
