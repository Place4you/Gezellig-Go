import type { Item } from '../content/schema.ts'

export type ReviewRow = {
  id: string
  nl: string
  en: string
  register: string
  comment: string
}

export const reviewHeader = ['id', 'nl', 'en', 'register', 'comment'] as const

/** A row is approved when the reviewer writes exactly this in the comment column. */
export const approvalWord = 'approved'

function csvEscape(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function parseCsv(csv: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i]
    if (inQuotes) {
      if (char === '"') {
        if (csv[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (char !== '\r') {
      field += char
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

export function itemsToReviewCsv(items: Item[]): string {
  const lines = [
    [...reviewHeader],
    ...items.map((item) => [item.id, item.nl, item.en, item.register, '']),
  ]
  return lines.map((line) => line.map(csvEscape).join(',')).join('\n') + '\n'
}

export function parseReviewCsv(csv: string): {
  rows: ReviewRow[]
  errors: string[]
} {
  const errors: string[] = []
  const raw = parseCsv(csv).filter((row) => row.some((cell) => cell !== ''))

  if (raw.length === 0) {
    return { rows: [], errors: ['the review sheet is empty'] }
  }

  const header = raw[0].map((cell) => cell.trim().toLowerCase())
  const expected = [...reviewHeader]
  if (header.join(',') !== expected.join(',')) {
    return {
      rows: [],
      errors: [
        `wrong header: expected "${expected.join(',')}", got "${header.join(',')}"`,
      ],
    }
  }

  const rows: ReviewRow[] = []
  for (let i = 1; i < raw.length; i++) {
    const cells = raw[i]
    if (cells.length !== expected.length) {
      errors.push(
        `line ${i + 1}: expected ${expected.length} columns, got ${cells.length}`,
      )
      continue
    }
    const [id, nl, en, register, comment] = cells
    rows.push({ id, nl, en, register, comment })
  }

  return { rows, errors }
}

export function applyReviewRows(
  items: Item[],
  rows: ReviewRow[],
  reviewer: string,
): {
  items: Item[]
  approvedIds: string[]
  errors: string[]
} {
  const errors: string[] = []
  const approvedIds: string[] = []
  const updated = items.map((item) => ({ ...item }))
  const seen = new Set<string>()

  for (const row of rows) {
    if (seen.has(row.id)) {
      errors.push(`duplicate row for "${row.id}"`)
      continue
    }
    seen.add(row.id)

    const index = updated.findIndex((item) => item.id === row.id)
    if (index === -1) {
      errors.push(`unknown item id "${row.id}"`)
      continue
    }

    if (row.comment.trim().toLowerCase() !== approvalWord) continue
    if (reviewer.trim() === '') {
      errors.push(`"${row.id}" is approved but no reviewer name was given`)
      continue
    }

    updated[index] = { ...updated[index], status: 'reviewed', reviewer }
    approvedIds.push(row.id)
  }

  return { items: updated, approvedIds, errors }
}
