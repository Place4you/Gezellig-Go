import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import { readCookie } from './http'

export const sessionCookieName = 'gg_session'
export const sessionMaxAgeSeconds = 30 * 24 * 60 * 60

const scryptKeyLength = 64
const scryptScheme = 'scrypt'

/** Per-user random salt; the stored value is `scrypt$<salt>$<hash>`. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, scryptKeyLength).toString('hex')
  return `${scryptScheme}$${salt}$${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== scryptScheme || !salt || !hash) return false
  const expected = Buffer.from(hash, 'hex')
  if (expected.length === 0) return false
  const actual = scryptSync(password, salt, expected.length)
  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  )
}

let dummyHash: string | undefined

/** Login runs a real scrypt even for unknown emails, to flatten timing. */
export function timingSafeDummyHash(): string {
  dummyHash ??= hashPassword('not-a-real-password')
  return dummyHash
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (email.length === 0 || email.length > 254) return null
  return emailPattern.test(email) ? email : null
}

export function isValidPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 8 && value.length <= 200
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createSessionToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, tokenHash: hashSessionToken(token) }
}

function sign(token: string, secret: string): string {
  return createHmac('sha256', secret).update(token).digest('base64url')
}

/** Cookie value: `<random token>.<HMAC>`, so a forged token is rejected. */
export function signSessionValue(token: string, secret: string): string {
  return `${token}.${sign(token, secret)}`
}

export function parseSessionValue(
  value: string,
  secret: string,
): string | null {
  const dot = value.lastIndexOf('.')
  if (dot <= 0) return null
  const token = value.slice(0, dot)
  const signature = value.slice(dot + 1)
  const expected = sign(token, secret)
  if (signature.length !== expected.length) return null
  if (
    !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null
  }
  return token
}

export function sessionTokenFromRequest(
  request: Request,
  secret: string,
): string | null {
  const raw = readCookie(request.headers.get('cookie'), sessionCookieName)
  return raw ? parseSessionValue(raw, secret) : null
}

/** Secure only over HTTPS, so `netlify dev` on http://localhost can still log in. */
function secureSuffix(request: Request): string {
  try {
    return new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  } catch {
    return '; Secure'
  }
}

export function sessionCookieHeader(
  request: Request,
  value: string,
): string {
  return `${sessionCookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionMaxAgeSeconds}${secureSuffix(request)}`
}

export function clearSessionCookieHeader(request: Request): string {
  return `${sessionCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureSuffix(request)}`
}
