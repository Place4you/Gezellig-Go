import type { Pool } from 'pg'
import { progressSchema } from '../../src/lib/progress'
import {
  clearSessionCookieHeader,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  isValidPassword,
  normalizeEmail,
  sessionCookieHeader,
  sessionMaxAgeSeconds,
  sessionTokenFromRequest,
  signSessionValue,
  timingSafeDummyHash,
  verifyPassword,
} from './lib/auth'
import { databaseUrl, getPool } from './lib/db'
import {
  clientIp,
  json,
  methodNotAllowed,
  readJson,
  sameOrigin,
} from './lib/http'
import { rateLimit } from './lib/rate-limit'

type Config = { pool: Pool; secret: string }
type SessionUser = { id: string; email: string }

/** No fallback secret and no DB means the API is simply unavailable. */
function getConfig(): Config | null {
  const secret = process.env.SESSION_SECRET
  if (!secret || !databaseUrl()) return null
  return { pool: getPool(), secret }
}

async function getSessionUser(
  request: Request,
  config: Config,
): Promise<SessionUser | null> {
  const token = sessionTokenFromRequest(request, config.secret)
  if (!token) return null
  const result = await config.pool.query(
    `select s.user_id as id, u.email
       from sessions s
       join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [hashSessionToken(token)],
  )
  return (result.rows[0] as SessionUser | undefined) ?? null
}

async function startSession(
  request: Request,
  config: Config,
  userId: string,
): Promise<string> {
  const { token, tokenHash } = createSessionToken()
  const expiresAt = new Date(Date.now() + sessionMaxAgeSeconds * 1000)
  await config.pool.query(
    'insert into sessions (user_id, token_hash, expires_at) values ($1, $2, $3)',
    [userId, tokenHash, expiresAt],
  )
  return sessionCookieHeader(
    request,
    signSessionValue(token, config.secret),
  )
}

function uniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  )
}

async function signup(
  request: Request,
  method: string,
  config: Config,
): Promise<Response> {
  if (method !== 'POST') return methodNotAllowed('POST')
  if (!sameOrigin(request)) return json({ error: 'Invalid request.' }, 403)
  const limited = rateLimit(`signup:${clientIp(request)}`)
  if (!limited.ok) {
    return json(
      { error: 'Too many attempts. Try again later.' },
      429,
      { 'retry-after': String(limited.retryAfter) },
    )
  }

  const body = await readJson(request)
  if (!body.ok) {
    return json(
      { error: 'Invalid request.' },
      body.reason === 'too-large' ? 413 : 400,
    )
  }
  const data = (body.data ?? {}) as Record<string, unknown>
  const email = normalizeEmail(data.email)
  const password = data.password
  if (!email || !isValidPassword(password)) {
    return json(
      {
        error:
          'Enter a valid email and a password of at least 8 characters.',
      },
      400,
    )
  }

  let user: SessionUser
  try {
    const result = await config.pool.query(
      'insert into users (email, password_hash) values ($1, $2) returning id, email',
      [email, hashPassword(password)],
    )
    user = result.rows[0] as SessionUser
  } catch (error) {
    if (uniqueViolation(error)) {
      // Generic on purpose: never reveal whether the email exists.
      return json(
        { error: 'Could not create an account with those details.' },
        409,
      )
    }
    return json({ error: 'Something went wrong.' }, 500)
  }

  const cookie = await startSession(request, config, user.id)
  return json({ user }, 201, { 'set-cookie': cookie })
}

async function login(
  request: Request,
  method: string,
  config: Config,
): Promise<Response> {
  if (method !== 'POST') return methodNotAllowed('POST')
  if (!sameOrigin(request)) return json({ error: 'Invalid request.' }, 403)
  const limited = rateLimit(`login:${clientIp(request)}`)
  if (!limited.ok) {
    return json(
      { error: 'Too many attempts. Try again later.' },
      429,
      { 'retry-after': String(limited.retryAfter) },
    )
  }

  const body = await readJson(request)
  if (!body.ok) {
    return json(
      { error: 'Invalid request.' },
      body.reason === 'too-large' ? 413 : 400,
    )
  }
  const data = (body.data ?? {}) as Record<string, unknown>
  const email = normalizeEmail(data.email)
  const password = typeof data.password === 'string' ? data.password : ''
  if (!email || !password) {
    return json({ error: 'Email or password is incorrect.' }, 401)
  }

  const result = await config.pool.query(
    'select id, email, password_hash from users where email = $1',
    [email],
  )
  const row = result.rows[0] as
    | { id: string; email: string; password_hash: string }
    | undefined
  // Always run scrypt, even for an unknown email, to flatten timing.
  const valid = verifyPassword(
    password,
    row?.password_hash ?? timingSafeDummyHash(),
  )
  if (!row || !valid) {
    return json({ error: 'Email or password is incorrect.' }, 401)
  }

  const cookie = await startSession(request, config, row.id)
  return json(
    { user: { id: row.id, email: row.email } },
    200,
    { 'set-cookie': cookie },
  )
}

async function logout(
  request: Request,
  method: string,
  config: Config,
): Promise<Response> {
  if (method !== 'POST') return methodNotAllowed('POST')
  const token = sessionTokenFromRequest(request, config.secret)
  if (token) {
    await config.pool.query(
      'delete from sessions where token_hash = $1',
      [hashSessionToken(token)],
    )
  }
  return json({ ok: true }, 200, {
    'set-cookie': clearSessionCookieHeader(request),
  })
}

async function me(
  request: Request,
  method: string,
  config: Config,
): Promise<Response> {
  if (method !== 'GET') return methodNotAllowed('GET')
  const user = await getSessionUser(request, config)
  if (!user) return json({ error: 'Not signed in.' }, 401)
  return json({ user })
}

async function progress(
  request: Request,
  method: string,
  config: Config,
): Promise<Response> {
  if (method !== 'GET' && method !== 'PUT' && method !== 'POST') {
    return methodNotAllowed('GET, PUT, POST')
  }
  const limited = rateLimit(`progress:${clientIp(request)}`, 60)
  if (!limited.ok) {
    return json(
      { error: 'Too many attempts. Try again later.' },
      429,
      { 'retry-after': String(limited.retryAfter) },
    )
  }

  const user = await getSessionUser(request, config)
  if (!user) return json({ error: 'Not signed in.' }, 401)

  if (method === 'GET') {
    const result = await config.pool.query(
      'select progress, updated_at from user_progress where user_id = $1',
      [user.id],
    )
    const row = result.rows[0] as
      | { progress: unknown; updated_at: Date | string }
      | undefined
    return json({
      progress: row?.progress ?? null,
      updatedAt: row?.updated_at ?? null,
    })
  }

  // State-changing request: same-origin check in depth of SameSite=Lax.
  if (!sameOrigin(request)) return json({ error: 'Invalid request.' }, 403)

  const body = await readJson(request)
  if (!body.ok) {
    return json(
      { error: 'Invalid request.' },
      body.reason === 'too-large' ? 413 : 400,
    )
  }
  const parsed = progressSchema.safeParse(
    (body.data as Record<string, unknown> | null)?.progress,
  )
  if (!parsed.success) {
    return json({ error: 'Invalid progress payload.' }, 400)
  }

  // user_id always comes from the session, never from the payload.
  const result = await config.pool.query(
    `insert into user_progress (user_id, progress, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (user_id) do update
       set progress = excluded.progress, updated_at = now()
     returning updated_at`,
    [user.id, JSON.stringify(parsed.data)],
  )
  return json({ updatedAt: (result.rows[0] as { updated_at: Date }).updated_at })
}

/**
 * Single API function for /api/* (see netlify.toml). Netlify Functions v2
 * style: Web Request in, Web Response out, TypeScript bundled by Netlify.
 */
export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const splat = url.searchParams.get('splat')
  const route = (splat ?? url.pathname.replace(/^.*\/api\/?/, ''))
    .replace(/^\/+|\/+$/g, '')
  const method = request.method.toUpperCase()

  const config = getConfig()
  if (!config) return json({ error: 'Sync is not configured.' }, 503)

  try {
    if (route === 'auth/signup') return await signup(request, method, config)
    if (route === 'auth/login') return await login(request, method, config)
    if (route === 'auth/logout') return await logout(request, method, config)
    if (route === 'auth/me') return await me(request, method, config)
    if (route === 'progress') return await progress(request, method, config)
    return json({ error: 'Not found.' }, 404)
  } catch {
    // Generic: never echo database or auth details to the client.
    return json({ error: 'Something went wrong.' }, 500)
  }
}
