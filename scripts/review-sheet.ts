import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  moduleFileSchema,
  type ModuleFile,
} from '../src/content/schema.ts'
import {
  applyReviewRows,
  itemsToReviewCsv,
  parseReviewCsv,
} from '../src/lib/review-sheet.ts'

// Usage:
//   node scripts/review-sheet.ts export [--out review.csv]
//   node scripts/review-sheet.ts import --file review.csv --reviewer "Name" [--write]

const contentDir = 'content/modules'
const args = process.argv.slice(2)
const command = args[0]

function flag(name: string): string | undefined {
  const index = args.indexOf(name)
  return index === -1 ? undefined : args[index + 1]
}

function listJsonFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  return entries.flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listJsonFiles(path)
    return entry.name.endsWith('.json') ? [path] : []
  })
}

function readModuleFiles(): { path: string; module: ModuleFile }[] {
  return listJsonFiles(contentDir).map((path) => ({
    path,
    module: moduleFileSchema.parse(JSON.parse(readFileSync(path, 'utf8'))),
  }))
}

if (command === 'export') {
  const csv = itemsToReviewCsv(
    readModuleFiles().flatMap((file) => file.module.items),
  )
  const out = flag('--out')
  if (out) {
    writeFileSync(out, csv)
    console.log(`Wrote review sheet to ${out}`)
  } else {
    process.stdout.write(csv)
  }
} else if (command === 'import') {
  const file = flag('--file')
  const reviewer = flag('--reviewer')
  const write = args.includes('--write')

  if (!file || !reviewer) {
    console.error('import needs --file <csv> and --reviewer "Name"')
    process.exit(1)
  }

  const parsed = parseReviewCsv(readFileSync(file, 'utf8'))
  const moduleFiles = readModuleFiles()
  const result = applyReviewRows(
    moduleFiles.flatMap((moduleFile) => moduleFile.module.items),
    parsed.rows,
    reviewer,
  )
  const errors = [...parsed.errors, ...result.errors]

  if (errors.length > 0) {
    console.error(`Review import failed with ${errors.length} error(s):`)
    for (const error of errors) console.error(`- ${error}`)
    process.exit(1)
  }

  if (write) {
    for (const moduleFile of moduleFiles) {
      const ids = new Set(moduleFile.module.items.map((item) => item.id))
      const updated = result.items.filter((item) => ids.has(item.id))
      writeFileSync(
        moduleFile.path,
        JSON.stringify({ ...moduleFile.module, items: updated }, null, 2) +
          '\n',
      )
    }
    console.log(`Marked ${result.approvedIds.length} item(s) as reviewed.`)
  } else {
    console.log(
      `Dry run: would mark ${result.approvedIds.length} item(s) as reviewed. Add --write to apply.`,
    )
    for (const id of result.approvedIds) console.log(`- ${id}`)
  }
} else {
  console.error('Usage: review-sheet.ts export|import ...')
  process.exit(1)
}
