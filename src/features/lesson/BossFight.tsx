import { useEffect, useRef, useReducer } from 'react'
import type { Item, Lesson } from '../../content/schema'
import AudioButton from '../../components/AudioButton'
import { bossReducer, createBossState, maxStrikes } from './boss'
import { buildOptions } from './drills'

export default function BossFight({
  lesson,
  items,
  onPassed,
}: {
  lesson: Lesson
  items: Item[]
  onPassed?: () => void
}) {
  const [state, dispatch] = useReducer(
    (current: ReturnType<typeof createBossState>, event: Parameters<typeof bossReducer>[1]) =>
      bossReducer(current, event, lesson.boss.nodes.length),
    undefined,
    createBossState,
  )
  const passedOnce = useRef(false)

  useEffect(() => {
    if (state.status === 'passed' && !passedOnce.current) {
      passedOnce.current = true
      onPassed?.()
    } else if (state.status !== 'passed') {
      passedOnce.current = false
    }
  }, [state.status, onPassed])

  const itemsById = new Map(items.map((item) => [item.id, item]))
  const node = lesson.boss.nodes[state.nodeIndex]
  const item = node ? itemsById.get(node.itemId) : undefined
  const unexpected = state.unexpectedReplyItemId
    ? itemsById.get(state.unexpectedReplyItemId)
    : undefined

  const options = item
    ? buildOptions(
        item.en,
        items.map((entry) => entry.en),
      )
    : []
  const prompt = unexpected ?? item

  function answer(option: string) {
    if (!item) return
    const localItems = items.filter(
      (entry) => entry.speaker === 'local' && entry.id !== item.id,
    )
    dispatch({
      type: 'answer',
      correct: option === item.en,
      unexpectedReplyItemId: localItems[0]?.id,
    })
  }

  return (
    <section className="boss" aria-label="Boss fight">
      <h3>Boss fight</h3>
      <p className="boss__rule">{lesson.boss.passRule}</p>
      <p className="boss__progress">
        Node {Math.min(state.nodeIndex + 1, lesson.boss.nodes.length)} of{' '}
        {lesson.boss.nodes.length} · {state.strikes}/{maxStrikes} mistakes
      </p>

      {state.status === 'asking' && prompt && (
        <>
          <div className="boss__bubble">
            <p lang="nl">{prompt.nl}</p>
            <AudioButton src={prompt.audio} label="Play" text={prompt.nl} />
          </div>

          {unexpected && (
            <>
              <p role="status">Unexpected reply! Ask the cashier to repeat.</p>
              <button type="button" onClick={() => dispatch({ type: 'repeat' })}>
                Please repeat
              </button>
            </>
          )}

          <div className="drill__options">
            {options.map((option) => (
              <button key={option} type="button" onClick={() => answer(option)}>
                {option}
              </button>
            ))}
          </div>
        </>
      )}

      {state.status === 'passed' && <p role="status">You passed the boss!</p>}

      {state.status === 'failed' && (
        <>
          <p role="status">The boss won this time.</p>
          <button type="button" onClick={() => dispatch({ type: 'reset' })}>
            Try again
          </button>
        </>
      )}
    </section>
  )
}
