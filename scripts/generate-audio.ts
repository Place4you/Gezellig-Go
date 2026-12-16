import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { z } from 'zod'
import { itemSchema, type Item } from '../src/content/schema.ts'

// Usage:
//   node scripts/generate-audio.ts --model <voice.onnx> [--dry-run] [--force] [--only <item-id>]
//
// Needs Piper (piper1-gpl) and ffmpeg on PATH, plus a Dutch voice model.
// Record the voice model's licence in docs/DECISIONS.md before using it.

const args = process.argv.slice(2)

function flag(name: string): string | undefined {
  const index = args.indexOf(name)
  return index === -1 ? undefined : args[index + 1]
}

function requireFlag(name: string): string {
  const value = flag(name)
  if (!value) {
    console.error(`Missing ${name}`)
    process.exit(1)
  }
  return value
}

const model = requireFlag('--model')
const only = flag('--only')
const dryRun = args.includes('--dry-run')
const force = args.includes('--force')

/** Public URL in the content ("audio/...") to the file on disk. */
function publicFile(publicPath: string): string {
  return join('public', publicPath)
}

function listJsonFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  return entries.flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return listJsonFiles(path)
    return entry.name.endsWith('.json') ? [path] : []
  })
}

function readItems(): Item[] {
  const itemFileSchema = z.array(itemSchema)
  return listJsonFiles('src/content')
    .filter((path) => path.endsWith('items.json'))
    .flatMap((path) =>
      itemFileSchema.parse(JSON.parse(readFileSync(path, 'utf8'))),
    )
}

function run(command: string, commandArgs: string[], input?: string): void {
  if (dryRun) {
    console.log(`${command} ${commandArgs.join(' ')}`)
    return
  }
  const result = spawnSync(command, commandArgs, {
    input,
    stdio: [input ? 'pipe' : 'inherit', 'inherit', 'inherit'],
  })
  if (result.status !== 0) {
    throw new Error(`${command} exited with ${result.status}`)
  }
}

function generate(item: Item, lengthScale: number, output: string): void {
  if (!force && existsSync(output)) {
    console.log(`skip (exists): ${output}`)
    return
  }

  const wav = output.replace(/\.mp3$/, '.wav')
  mkdirSync(dirname(output), { recursive: true })

  run('piper', [
    '--model',
    model,
    '--length-scale',
    String(lengthScale),
    '--output-file',
    wav,
  ], item.nl)

  run('ffmpeg', ['-y', '-i', wav, '-codec:a', 'libmp3lame', '-qscale:a', '4', output])

  if (!dryRun) rmSync(wav, { force: true })
}

const items = readItems().filter((item) => !only || item.id === only)

if (items.length === 0) {
  console.error(only ? `No item found with id "${only}"` : 'No items found')
  process.exit(1)
}

let failed = 0
for (const item of items) {
  for (const [lengthScale, output] of [
    [1, publicFile(item.audio)],
    [1.4, publicFile(item.audioSlow)],
  ] as const) {
    try {
      generate(item, lengthScale, output)
    } catch (error) {
      failed++
      console.error(`${item.id}: ${(error as Error).message}`)
    }
  }
}

if (failed > 0) {
  console.error(`${failed} file(s) failed.`)
  process.exit(1)
}
console.log(`Done: ${items.length} item(s), ${items.length * 2} audio file(s).`)
