import { z } from 'zod'
import {
  itemSchema,
  lessonSchema,
  type Item,
  type Lesson,
} from '../content/schema.ts'

const itemFileSchema = z.array(itemSchema)
const lessonFileSchema = z.array(lessonSchema)

function loadFiles<T>(modules: Record<string, unknown>, schema: z.ZodType<T[]>): T[] {
  return Object.values(modules).flatMap((data) => schema.parse(data))
}

const itemModules = import.meta.glob('../content/**/items.json', {
  eager: true,
  import: 'default',
})
const lessonModules = import.meta.glob('../content/**/lessons.json', {
  eager: true,
  import: 'default',
})

export const items: Item[] = loadFiles(itemModules, itemFileSchema)
export const lessons: Lesson[] = loadFiles(lessonModules, lessonFileSchema)

const itemsById = new Map(items.map((item) => [item.id, item]))
const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]))

export function getLesson(id: string): Lesson | undefined {
  return lessonsById.get(id)
}

export function getItems(ids: string[]): Item[] {
  return ids.flatMap((id) => {
    const item = itemsById.get(id)
    return item ? [item] : []
  })
}
