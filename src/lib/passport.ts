import type { Lesson } from '../content/schema'
import type { Progress } from './progress'

export function lessonStampId(lessonId: string): string {
  return `lesson:${lessonId}`
}

export function moduleStampId(moduleId: string): string {
  return `module:${moduleId}`
}

/**
 * Stamp rule: one stamp per completed lesson, plus one module stamp when
 * every lesson of that module is completed.
 */
export function earnedStampIds(progress: Progress, lessons: Lesson[]): string[] {
  const completed = new Set(progress.completedLessons)
  const stamps = new Set<string>()

  for (const lesson of lessons) {
    if (completed.has(lesson.id)) stamps.add(lessonStampId(lesson.id))
  }

  const moduleIds = [...new Set(lessons.map((lesson) => lesson.moduleId))]
  for (const moduleId of moduleIds) {
    const moduleLessons = lessons.filter(
      (lesson) => lesson.moduleId === moduleId,
    )
    if (moduleLessons.every((lesson) => completed.has(lesson.id))) {
      stamps.add(moduleStampId(moduleId))
    }
  }

  return [...stamps]
}

/** Adds all stamps the progress has earned; returns the same object if none are new. */
export function awardStamps(progress: Progress, lessons: Lesson[]): Progress {
  const stamps = [
    ...new Set([...progress.stamps, ...earnedStampIds(progress, lessons)]),
  ]
  if (stamps.length === progress.stamps.length) return progress
  return { ...progress, stamps }
}
