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
  const answered = Math.min(state.nodeIndex, lesson.boss.nodes.length)
  const livesLeft = maxStrikes - state.strikes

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

      <div className="boss__status">
        <div
          className="boss__segments"
          role="progressbar"
          aria-label="Boss progress"
          aria-valuemin={0}
          aria-valuemax={lesson.boss.nodes.length}
          aria-valuenow={answered}
        >
          {lesson.boss.nodes.map((bossNode, index) => (
            <span
              key={bossNode.id}
              className={
                index < answered
                  ? 'boss__segment is-done'
                  : index === answered && state.status === 'asking'
                    ? 'boss__segment is-current'
                    : 'boss__segment'
              }
            />
          ))}
        </div>
        <p className="boss__lives">
          <span className="boss__hearts" aria-hidden="true">
            {'♥'.repeat(livesLeft)}
            {'♡'.repeat(maxStrikes - livesLeft)}
          </span>
          <span>
            {livesLeft} {livesLeft === 1 ? 'life' : 'lives'} left
          </span>
        </p>
      </div>

      {state.status === 'asking' && prompt && (
        <>
          <div className="boss__bubble">
            <p lang="nl">{prompt.nl}</p>
            <AudioButton src={prompt.audio} label="Play" text={prompt.nl} />
          </div>

          {unexpected && (
            <>
              <p role="status" className="boss__unexpected">
                Unexpected reply! Ask the cashier to repeat.
              </p>
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => dispatch({ type: 'repeat' })}
              >
                Please repeat
              </button>
            </>
          )}

          <div className="drill__options boss__options">
            {options.map((option, index) => (
              <button
                key={option}
                type="button"
                className="boss__option"
                onClick={() => answer(option)}
              >
                <span className="option-badge" aria-hidden="true">
                  {String.fromCharCode(65 + index)}
                </span>
                <span>{option}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {state.status === 'passed' && (
        <p role="status" className="boss__result boss__result--passed">
          You passed the boss!
        </p>
      )}

      {state.status === 'failed' && (
        <>
          <p role="status" className="boss__result boss__result--failed">
            The boss won this time.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => dispatch({ type: 'reset' })}
          >
            Try again
          </button>
        </>
      )}
    </section>
  )
}
