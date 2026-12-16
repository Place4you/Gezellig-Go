import { describe, expect, it } from 'vitest'
import type { Item } from '../src/content/schema'
import {
  applyReviewRows,
  itemsToReviewCsv,
  parseReviewCsv,
} from '../src/lib/review-sheet'

const item = (overrides: Partial<Item> = {}): Item => ({
  id: 'm3-shop-1',
  nl: 'Goedemiddag.',
  en: 'Good afternoon.',
  register: 'neutral',
  critical: false,
  speaker: 'local',
  pronunciationTip: 'Stress on MID.',
  audio: 'audio/m3/shop-1.mp3',
  audioSlow: 'audio/m3/shop-1-slow.mp3',
  status: 'draft',
  ...overrides,
})

describe('review sheet', () => {
  it('exports one row per item with the agreed columns', () => {
    const csv = itemsToReviewCsv([item()])
    const lines = csv.trim().split('\n')
    expect(lines[0]).toBe('id,nl,en,register,comment')
    expect(lines[1]).toBe('m3-shop-1,Goedemiddag.,Good afternoon.,neutral,')
  })

  it('escapes commas and quotes', () => {
    const csv = itemsToReviewCsv([
      item({ id: 'a,1', nl: 'Hij zei "hallo", toch?', en: 'He said hello.' }),
    ])
    const parsed = parseReviewCsv(csv)
    expect(parsed.errors).toEqual([])
    expect(parsed.rows[0]).toMatchObject({
      id: 'a,1',
      nl: 'Hij zei "hallo", toch?',
    })
  })

  it('round-trips an exported sheet', () => {
    const items = [item(), item({ id: 'm3-shop-2' })]
    const parsed = parseReviewCsv(itemsToReviewCsv(items))
    expect(parsed.errors).toEqual([])
    expect(parsed.rows.map((row) => row.id)).toEqual(['m3-shop-1', 'm3-shop-2'])
  })

  it('rejects a sheet with the wrong header', () => {
    const parsed = parseReviewCsv('id,nl,en\nm3-shop-1,Hoi,Hi\n')
    expect(parsed.errors).toHaveLength(1)
    expect(parsed.errors[0]).toContain('wrong header')
  })

  it('only marks rows whose comment is exactly "approved"', () => {
    const csv =
      'id,nl,en,register,comment\n' +
      'm3-shop-1,Goedemiddag.,Good afternoon.,neutral,approved\n' +
      'm3-shop-2,Hoi.,Hi.,informal,check spelling\n'
    const { rows } = parseReviewCsv(csv)
    const result = applyReviewRows([item(), item({ id: 'm3-shop-2' })], rows, 'Owner')
    expect(result.errors).toEqual([])
    expect(result.approvedIds).toEqual(['m3-shop-1'])
    expect(result.items[0]).toMatchObject({
      status: 'reviewed',
      reviewer: 'Owner',
    })
    expect(result.items[1].status).toBe('draft')
  })

  it('reports unknown ids', () => {
    const { rows } = parseReviewCsv(
      'id,nl,en,register,comment\nm3-nope,Hoi.,Hi.,neutral,approved\n',
    )
    const result = applyReviewRows([item()], rows, 'Owner')
    expect(result.errors).toEqual(['unknown item id "m3-nope"'])
  })

  it('refuses an approval without a reviewer name', () => {
    const { rows } = parseReviewCsv(
      'id,nl,en,register,comment\nm3-shop-1,Hoi.,Hi.,neutral,approved\n',
    )
    const result = applyReviewRows([item()], rows, '  ')
    expect(result.approvedIds).toEqual([])
    expect(result.errors[0]).toContain('no reviewer name')
  })
})
