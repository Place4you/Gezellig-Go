import { z } from 'zod'
import {
  moduleFileSchema,
  type Item,
  type Lesson,
  type ModuleFile,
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
  modules: Map<string, ModuleFile>
  errors: string[]
}

function formatIssues(prefix: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const location = issue.path.length > 0 ? ` at ${issue.path.join('.')}` : ''
    return `${prefix}${location}: ${issue.message}`
  })
}

/**
 * Validates drop-in module files (`content/modules/<module-id>.json`).
 * Cross-module ids must stay unique; a lesson must belong to its module;
 * every drill, boss node and lesson reference must point at a real item.
 */
export function validateContent(
  files: ContentFile[],
  options: ContentValidationOptions = {},
): ContentValidationResult {
  const errors: string[] = []
  const items = new Map<string, Item>()
  const lessons = new Map<string, Lesson>()
  const modules = new Map<string, ModuleFile>()

  for (const file of files) {
    const parsed = moduleFileSchema.safeParse(file.data)
    if (!parsed.success) {
      errors.push(...formatIssues(file.path, parsed.error))
      continue
    }
    const moduleFile = parsed.data

    if (modules.has(moduleFile.id)) {
      errors.push(`${file.path}: duplicate module id "${moduleFile.id}"`)
    } else {
      modules.set(moduleFile.id, moduleFile)
    }

    for (const item of moduleFile.items) {
      if (items.has(item.id)) {
        errors.push(`${file.path}: duplicate item id "${item.id}"`)
      } else {
        items.set(item.id, item)
      }
    }

    for (const lesson of moduleFile.lessons) {
      if (lesson.moduleId !== moduleFile.id) {
        errors.push(
          `lesson "${lesson.id}": moduleId "${lesson.moduleId}" does not match module "${moduleFile.id}"`,
        )
      }
      if (lessons.has(lesson.id)) {
        errors.push(`${file.path}: duplicate lesson id "${lesson.id}"`)
      } else {
        lessons.set(lesson.id, lesson)
      }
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

  return { items, lessons, modules, errors }
}
