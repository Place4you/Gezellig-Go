export function json(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  })
}

export function methodNotAllowed(allow: string): Response {
  return json({ error: 'Method not allowed.' }, 405, { allow })
}

export type JsonResult =
  | { ok: true; data: unknown }
  | { ok: false; reason: 'invalid' | 'too-large' }

/** Reads a JSON body with a hard byte cap (progress payloads stay small). */
export async function readJson(
  request: Request,
  maxBytes = 100_000,
): Promise<JsonResult> {
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > maxBytes) return { ok: false, reason: 'too-large' }

  let text: string
  try {
    text = await request.text()
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (text.length > maxBytes) return { ok: false, reason: 'too-large' }

  try {
    return { ok: true, data: JSON.parse(text) }
  } catch {
    return { ok: false, reason: 'invalid' }
  }
}

export function readCookie(
  header: string | null,
  name: string,
): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const [cookieName, ...rest] = part.trim().split('=')
    if (cookieName === name) return rest.join('=')
  }
  return null
}

/** Same-origin check for state-changing requests (CSRF defence in depth). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === new URL(request.url).host
  } catch {
    return false
  }
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') ?? 'unknown'
}
