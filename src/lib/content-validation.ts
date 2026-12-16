import { z } from 'zod'
import {
  itemSchema,
  lessonSchema,
  type Item,
  type Lesson,
} from '../content/schema.ts'

export type ContentFile = {
  path: string
  data: unknown
}

export type ContentValidationOptions = {
  /** Release builds fail while any item is still a draft. */
  requireReviewed?: boolean
}

export type ContentValidationResult = {
  items: Map<string, Item>
  lessons: Map<string, Lesson>
  errors: string[]
}

const itemFileSchema = z.array(itemSchema)
const lessonFileSchema = z.array(lessonSchema)

function formatIssues(prefix: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const location = issue.path.length > 0 ? ` at ${issue.path.join('.')}` : ''
    return `${prefix}${location}: ${issue.message}`
  })
}

export function validateContent(
  files: ContentFile[],
  options: ContentValidationOptions = {},
): ContentValidationResult {
  const errors: string[] = []
  const items = new Map<string, Item>()
  const lessons = new Map<string, Lesson>()

  for (const file of files) {
    if (file.path.endsWith('items.json')) {
      const parsed = itemFileSchema.safeParse(file.data)
      if (!parsed.success) {
        errors.push(...formatIssues(file.path, parsed.error))
        continue
      }
      for (const item of parsed.data) {
        if (items.has(item.id)) {
          errors.push(`${file.path}: duplicate item id "${item.id}"`)
        } else {
          items.set(item.id, item)
        }
      }
    } else if (file.path.endsWith('lessons.json')) {
      const parsed = lessonFileSchema.safeParse(file.data)
      if (!parsed.success) {
        errors.push(...formatIssues(file.path, parsed.error))
        continue
      }
      for (const lesson of parsed.data) {
        if (lessons.has(lesson.id)) {
          errors.push(`${file.path}: duplicate lesson id "${lesson.id}"`)
        } else {
          lessons.set(lesson.id, lesson)
        }
      }
    } else {
      errors.push(
        `${file.path}: unknown content file (expected *items.json or *lessons.json)`,
      )
    }
  }

  for (const lesson of lessons.values()) {
    for (const itemId of lesson.itemIds) {
      if (!items.has(itemId)) {
        errors.push(
          `lesson "${lesson.id}": itemIds references unknown item "${itemId}"`,
        )
      }
    }
    for (const drill of lesson.drills) {
      for (const itemId of drill.itemIds) {
        if (!items.has(itemId)) {
          errors.push(
            `lesson "${lesson.id}", drill "${drill.id}": references unknown item "${itemId}"`,
          )
        }
      }
    }
    for (const node of lesson.boss.nodes) {
      if (!items.has(node.itemId)) {
        errors.push(
          `lesson "${lesson.id}", boss node "${node.id}": references unknown item "${node.itemId}"`,
        )
      }
    }
  }

  if (options.requireReviewed) {
    for (const item of items.values()) {
      if (item.status !== 'reviewed') {
        errors.push(
          `item "${item.id}": still ${item.status}; release builds need reviewed content`,
        )
      }
    }
  }

  return { items, lessons, errors }
}
