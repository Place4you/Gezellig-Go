import { moduleFiles } from './content'

export type ModuleMeta = {
  number: number
  /** Short name shown on the passport, e.g. "Supermarket Master". */
  title: string
  /** Theme shown on the home summary card, e.g. "At the Supermarket". */
  theme: string
}

/** Metadata comes from the module JSON, so new modules need no code change. */
export function getModuleMeta(moduleId: string): ModuleMeta {
  const moduleFile = moduleFiles.find((entry) => entry.id === moduleId)
  if (!moduleFile) return { number: 0, title: moduleId, theme: moduleId }
  return {
    number: moduleFile.number,
    title: moduleFile.title,
    theme: moduleFile.theme,
  }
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
