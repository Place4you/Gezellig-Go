import type { Progress } from './progress'

const dayInMs = 24 * 60 * 60 * 1000

/** Days until an item is shown again, per Leitner box (owner decision: 1/2/4/8/16). */
export const boxIntervalsInDays = [1, 2, 4, 8, 16]

export const maxBox = boxIntervalsInDays.length - 1

/**
 * Schedules one answer: correct moves the item one box up, wrong sends it
 * back to box 0 and puts it in the mistake deck. `now` is passed in so
 * tests can use a fake clock.
 */
export function scheduleItem(
  progress: Progress,
  itemId: string,
  correct: boolean,
  now: Date,
): Progress {
  const current = progress.items[itemId] ?? {
    box: 0,
    due: now.toISOString(),
    mistakes: 0,
  }
  const box = correct ? Math.min(current.box + 1, maxBox) : 0
  const due = new Date(
    now.getTime() + boxIntervalsInDays[box] * dayInMs,
  ).toISOString()
  const mistakes = current.mistakes + (correct ? 0 : 1)

  return {
    ...progress,
    items: { ...progress.items, [itemId]: { box, due, mistakes } },
    mistakes: correct
      ? progress.mistakes.filter((id) => id !== itemId)
      : [...new Set([...progress.mistakes, itemId])],
  }
}

/** Items whose due date has passed, oldest first. */
export function dueItems(progress: Progress, now: Date): string[] {
  return Object.entries(progress.items)
    .filter(([, item]) => new Date(item.due).getTime() <= now.getTime())
    .sort((a, b) => new Date(a[1].due).getTime() - new Date(b[1].due).getTime())
    .map(([id]) => id)
}

/**
 * Adds phrases to the review schedule for the first time. Existing records
 * are never touched, so repeating a lesson keeps its box, due date and
 * mistake count. New items start in box 0 and are due after one day.
 */
export function enrollItems(
  progress: Progress,
  itemIds: string[],
  now: Date,
): Progress {
  const items = { ...progress.items }
  let changed = false
  for (const itemId of itemIds) {
    if (items[itemId]) continue
    items[itemId] = {
      box: 0,
      due: new Date(
        now.getTime() + boxIntervalsInDays[0] * dayInMs,
      ).toISOString(),
      mistakes: 0,
    }
    changed = true
  }
  return changed ? { ...progress, items } : progress
}

/** The mistake deck first, then due items, without duplicates. */
export function reviewQueue(progress: Progress, now: Date): string[] {
  return [...new Set([...progress.mistakes, ...dueItems(progress, now)])]
}
