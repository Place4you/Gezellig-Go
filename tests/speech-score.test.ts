import { describe, expect, it } from 'vitest'
import { normalizeSpeech, scoreSpeech, speechPasses } from '../src/lib/speech-score'

describe('speech scoring', () => {
  it('normalizes case and punctuation', () => {
    expect(normalizeSpeech('  Mag ik een tasje?  ')).toBe('mag ik een tasje')
  })

  it('gives a perfect attempt 10', () => {
    const result = scoreSpeech('Mag ik een tasje?', 'Mag ik een tasje')
    expect(result.score).toBe(10)
    expect(result.wordScore).toBe(6)
    expect(result.completeness).toBe(2)
    expect(result.attempt).toBe(2)
    expect(result.tip).toMatch(/Great job/)
  })

  it('gives 0 when nothing was heard', () => {
    const result = scoreSpeech('Mag ik een tasje?', '')
    expect(result.score).toBe(0)
    expect(result.tip).toMatch(/did not hear anything/)
  })

  it('rewards a partial attempt and points at the missing word', () => {
    const result = scoreSpeech('Mag ik een tasje alstublieft', 'Mag ik een tas')
    expect(result.matchedWords).toBe(3)
    expect(result.wordScore).toBe(4)
    expect(result.score).toBe(8)
    expect(result.tip).toMatch(/"tasje"/)
  })

  it('gives only attempt credit for unrelated words', () => {
    const result = scoreSpeech('Mag ik een tasje?', 'De trein is te laat vandaag')
    expect(result.matchedWords).toBe(0)
    expect(result.score).toBe(2)
    expect(result.tip).toMatch(/different words/)
  })

  it('flags extra words when every target word is present', () => {
    const result = scoreSpeech(
      'Dank u wel',
      'dank u wel heel erg bedankt voor alles',
    )
    expect(result.matchedWords).toBe(3)
    expect(result.score).toBe(8)
    expect(result.tip).toMatch(/without extra words/)
  })

  it('keeps the score between 0 and 10', () => {
    for (const heard of ['', 'mag ik', 'mag ik een tasje alstublieft', 'x y z']) {
      const score = scoreSpeech('Mag ik een tasje alstublieft', heard).score
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(10)
    }
  })
})

describe('speechPasses', () => {
  it('passes only scores strictly above 6', () => {
    expect(speechPasses(0)).toBe(false)
    expect(speechPasses(6)).toBe(false)
    expect(speechPasses(6.1)).toBe(true)
    expect(speechPasses(7)).toBe(true)
    expect(speechPasses(10)).toBe(true)
    expect(speechPasses(Number.NaN)).toBe(false)
  })
})
