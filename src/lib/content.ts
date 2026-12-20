import {
  moduleFileSchema,
  type Item,
  type Lesson,
  type ModuleFile,
} from '../content/schema.ts'

/**
 * Drop-in modules: every `content/modules/*.json` is imported statically at
 * build time, so Vite bundles it and the service worker precaches it. There
 * is no runtime fetch and the app keeps working offline.
 */
const moduleModules = import.meta.glob('../../content/modules/*.json', {
  eager: true,
  import: 'default',
})

export const moduleFiles: ModuleFile[] = Object.values(moduleModules).map(
  (data) => moduleFileSchema.parse(data),
)

export const items: Item[] = moduleFiles.flatMap(
  (moduleFile) => moduleFile.items,
)
export const lessons: Lesson[] = moduleFiles.flatMap(
  (moduleFile) => moduleFile.lessons,
)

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
