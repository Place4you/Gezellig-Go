import { describe, expect, it } from 'vitest'
import { parseHash } from '../src/lib/hash-router'

describe('parseHash', () => {
  it('treats an empty hash as home', () => {
    expect(parseHash('')).toEqual({ path: '/', segments: [] })
    expect(parseHash('#')).toEqual({ path: '/', segments: [] })
    expect(parseHash('#/')).toEqual({ path: '/', segments: [] })
  })

  it('splits a nested route', () => {
    expect(parseHash('#/lesson/m3-l1')).toEqual({
      path: '/lesson/m3-l1',
      segments: ['lesson', 'm3-l1'],
    })
  })

  it('ignores a query string and a trailing slash', () => {
    expect(parseHash('#/review/?box=2')).toEqual({
      path: '/review',
      segments: ['review'],
    })
  })

  it('decodes URL-encoded segments', () => {
    expect(parseHash('#/lesson/m3%20l1').segments).toEqual(['lesson', 'm3 l1'])
  })
})
