import type { Drill, Item } from '../../content/schema'
import ListenDrill from './ListenDrill'
import OrderDrill from './OrderDrill'
import TranslateDrill from './TranslateDrill'
import VocabIntro from './VocabIntro'

export default function DrillCard({
  drill,
  items,
  pool,
  onAnswered,
}: {
  drill: Drill
  items: Item[]
  pool: Item[]
  onAnswered?: (drillId: string) => void
}) {
  const item = items[0]
  if (!item) return null
  const answered = () => onAnswered?.(drill.id)

  return (
    <section className="drill-card" aria-label={`Drill ${drill.id}`}>
      {drill.type === 'translate' && <VocabIntro item={item} />}
      {drill.type === 'listen' && (
        <ListenDrill item={item} pool={pool} onAnswered={answered} />
      )}
      {drill.type === 'translate' && (
        <TranslateDrill item={item} onAnswered={answered} />
      )}
      {drill.type === 'order' && (
        <OrderDrill item={item} onAnswered={answered} />
      )}
      {!['listen', 'translate', 'order'].includes(drill.type) && (
        <p>Unknown drill type: {drill.type}</p>
      )}
    </section>
  )
}
