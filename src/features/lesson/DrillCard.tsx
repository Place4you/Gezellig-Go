import type { Drill, Item } from '../../content/schema'
import ListenDrill from './ListenDrill'
import OrderDrill from './OrderDrill'
import TranslateDrill from './TranslateDrill'

export default function DrillCard({
  drill,
  items,
  pool,
}: {
  drill: Drill
  items: Item[]
  pool: Item[]
}) {
  const item = items[0]
  if (!item) return null

  return (
    <section className="drill-card" aria-label={`Drill ${drill.id}`}>
      {drill.type === 'listen' && <ListenDrill item={item} pool={pool} />}
      {drill.type === 'translate' && <TranslateDrill item={item} />}
      {drill.type === 'order' && <OrderDrill item={item} />}
      {!['listen', 'translate', 'order'].includes(drill.type) && (
        <p>Unknown drill type: {drill.type}</p>
      )}
    </section>
  )
}
