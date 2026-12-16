export const maxStrikes = 2

export type BossState = {
  nodeIndex: number
  strikes: number
  status: 'asking' | 'passed' | 'failed'
  lastAnswerCorrect: boolean | null
  unexpectedReplyItemId: string | null
}

export type BossEvent =
  | { type: 'answer'; correct: boolean; unexpectedReplyItemId?: string }
  | { type: 'repeat' }
  | { type: 'reset' }

export function createBossState(): BossState {
  return {
    nodeIndex: 0,
    strikes: 0,
    status: 'asking',
    lastAnswerCorrect: null,
    unexpectedReplyItemId: null,
  }
}

export function bossReducer(
  state: BossState,
  event: BossEvent,
  nodeCount: number,
): BossState {
  if (event.type === 'reset') return createBossState()
  if (state.status !== 'asking') return state

  switch (event.type) {
    case 'repeat':
      return { ...state, unexpectedReplyItemId: null }
    case 'answer': {
      if (event.correct) {
        const nodeIndex = state.nodeIndex + 1
        return {
          nodeIndex,
          strikes: state.strikes,
          status: nodeIndex >= nodeCount ? 'passed' : 'asking',
          lastAnswerCorrect: true,
          unexpectedReplyItemId: null,
        }
      }

      const strikes = state.strikes + 1
      const failed = strikes >= maxStrikes
      return {
        ...state,
        strikes,
        status: failed ? 'failed' : 'asking',
        lastAnswerCorrect: false,
        unexpectedReplyItemId: failed
          ? null
          : (event.unexpectedReplyItemId ?? null),
      }
    }
  }
}
