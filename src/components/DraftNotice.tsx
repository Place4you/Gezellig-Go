import { items } from '../lib/content'

/**
 * Shown in production too, until native speakers finish reviewing the
 * Dutch content. Never changes the content status itself.
 */
export default function DraftNotice() {
  const drafts = items.filter((item) => item.status === 'draft').length
  if (drafts === 0) return null

  return (
    <p className="draft-notice" role="note">
      Dutch content is still being reviewed by native speakers, so some
      phrases may change.
    </p>
  )
}
