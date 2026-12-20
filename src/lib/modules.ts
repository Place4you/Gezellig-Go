export type ModuleMeta = {
  number: number
  /** Short name shown on the passport, e.g. "Supermarket Master". */
  title: string
  /** Theme shown on the home summary card, e.g. "At the Supermarket". */
  theme: string
}

const moduleMeta: Record<string, ModuleMeta> = {
  'module-3': {
    number: 3,
    title: 'Supermarket Master',
    theme: 'At the Supermarket',
  },
}

export function getModuleMeta(moduleId: string): ModuleMeta {
  return moduleMeta[moduleId] ?? { number: 0, title: moduleId, theme: moduleId }
}

export type ModuleCompletion = {
  done: number
  total: number
  /** Whole percent, 0-100. */
  percent: number
}

/** Overall module completion, shared by the home hero and the lesson header. */
export function moduleProgress(
  completedLessonIds: readonly string[],
  moduleLessons: readonly { id: string }[],
): ModuleCompletion {
  const total = moduleLessons.length
  const completed = new Set(completedLessonIds)
  const done = moduleLessons.filter((lesson) => completed.has(lesson.id)).length
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  }
}
