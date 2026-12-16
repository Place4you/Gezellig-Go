import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Minimal content validator (T02). T10 replaces it with the Zod schemas.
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
const seenIds = new Map<string, string>()

for (const file of listJsonFiles(contentDir)) {
  let data: unknown
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    errors.push(`${file}: invalid JSON (${(error as Error).message})`)
    continue
  }

  const entries = Array.isArray(data) ? data : [data]
  for (const entry of entries) {
    if (typeof entry !== 'object' || entry === null) continue
    const record = entry as Record<string, unknown>

    if (typeof record.id === 'string') {
      const previous = seenIds.get(record.id)
      if (previous) {
        errors.push(`${file}: duplicate id "${record.id}" (also in ${previous})`)
      } else {
        seenIds.set(record.id, file)
      }
    }

    if (requireReviewed && record.status === 'draft') {
      errors.push(`${file}: "${String(record.id)}" is still a draft`)
    }
  }
}

if (errors.length > 0) {
  console.error(`Content validation failed with ${errors.length} error(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(`Content OK: ${seenIds.size} item(s), ${requireReviewed ? 'all reviewed' : 'drafts allowed'}.`)
