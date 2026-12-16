import { describe, expect, it } from 'vitest'
import { bossReducer, createBossState, maxStrikes } from '../src/features/lesson/boss'

describe('bossReducer', () => {
  it('passes when every node is answered correctly', () => {
    let state = bossReducer(createBossState(), { type: 'answer', correct: true }, 2)
    expect(state.nodeIndex).toBe(1)
    expect(state.status).toBe('asking')

    state = bossReducer(state, { type: 'answer', correct: true }, 2)
    expect(state.status).toBe('passed')
    expect(state.strikes).toBe(0)
  })

  it('fails after the maximum number of mistakes', () => {
    let state = bossReducer(
      createBossState(),
      { type: 'answer', correct: false, unexpectedReplyItemId: 'x' },
      2,
    )
    expect(state.status).toBe('asking')
    expect(state.unexpectedReplyItemId).toBe('x')

    state = bossReducer(state, { type: 'answer', correct: false }, 2)
    expect(state.strikes).toBe(maxStrikes)
    expect(state.status).toBe('failed')
  })

  it('clears the unexpected reply when the learner asks to repeat', () => {
    let state = bossReducer(
      createBossState(),
      { type: 'answer', correct: false, unexpectedReplyItemId: 'x' },
      2,
    )
    state = bossReducer(state, { type: 'repeat' }, 2)
    expect(state.unexpectedReplyItemId).toBeNull()
  })

  it('still passes after one mistake', () => {
    let state = bossReducer(createBossState(), { type: 'answer', correct: false }, 1)
    state = bossReducer(state, { type: 'answer', correct: true }, 1)
    expect(state.status).toBe('passed')
    expect(state.strikes).toBe(1)
  })

  it('resets to a fresh fight', () => {
    const failed = bossReducer(
      bossReducer(createBossState(), { type: 'answer', correct: false }, 1),
      { type: 'answer', correct: false },
      1,
    )
    expect(failed.status).toBe('failed')
    expect(bossReducer(failed, { type: 'reset' }, 1)).toEqual(createBossState())
  })
})
