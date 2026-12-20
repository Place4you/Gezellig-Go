import { describe, expect, it } from 'vitest'
import { moduleProgress } from '../src/lib/modules'

describe('moduleProgress', () => {
  it('is 0% when nothing is completed', () => {
    expect(moduleProgress([], [{ id: 'a' }, { id: 'b' }])).toEqual({
      done: 0,
      total: 2,
      percent: 0,
    })
  })

  it('rounds the percentage', () => {
    expect(moduleProgress(['a'], [{ id: 'a' }, { id: 'b' }, { id: 'c' }])).toEqual(
      { done: 1, total: 3, percent: 33 },
    )
  })

  it('is 100% when every lesson is done and ignores unknown ids', () => {
    expect(
      moduleProgress(['a', 'b', 'elsewhere'], [{ id: 'a' }, { id: 'b' }]),
    ).toEqual({ done: 2, total: 2, percent: 100 })
  })

  it('handles an empty module', () => {
    expect(moduleProgress(['a'], [])).toEqual({ done: 0, total: 0, percent: 0 })
  })
})
