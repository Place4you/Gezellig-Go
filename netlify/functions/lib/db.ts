import { Pool } from 'pg'

let pool: Pool | undefined

/**
 * Netlify DB injects NETLIFY_DATABASE_URL; DATABASE_URL is the local/other
 * fallback. No connection string, no pool: callers must answer 503 first.
 */
export function databaseUrl(): string | undefined {
  return process.env.NETLIFY_DATABASE_URL ?? process.env.DATABASE_URL
}

export function getPool(): Pool {
  const connectionString = databaseUrl()
  if (!connectionString) throw new Error('Database is not configured')
  pool ??= new Pool({ connectionString, max: 1 })
  return pool
}
