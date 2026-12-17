import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  validateContent,
  type ContentFile,
} from '../src/lib/content-validation.ts'

// Usage: node scripts/validate-content.ts [--require-reviewed]

const contentDir = 'src/content'
const requireReviewed = process.argv.includes('--require-reviewed')

function listJsonFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  return entries.flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listJsonFiles(path)
    return entry.name.endsWith('.json') ? [path] : []
  })
}

const errors: string[] = []
const files: ContentFile[] = []

for (const path of listJsonFiles(contentDir)) {
  try {
    files.push({ path, data: JSON.parse(readFileSync(path, 'utf8')) })
  } catch (error) {
    errors.push(`${path}: invalid JSON (${(error as Error).message})`)
  }
}

const result = validateContent(files, { requireReviewed })
errors.push(...result.errors)

// Every referenced audio file must exist (normal and slow).
for (const item of result.items.values()) {
  for (const field of ['audio', 'audioSlow'] as const) {
    const path = join('public', item[field])
    if (!existsSync(path)) {
      errors.push(`${item.id}: missing ${field} file ${path}`)
    }
  }
}

if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(
  `Content OK: ${result.items.size} item(s), ${result.lessons.size} lesson(s), ${
    requireReviewed ? 'all reviewed' : 'drafts allowed'
  }.`,
)
