import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  defaultProgress,
  loadProgress,
  saveProgress,
} from '../src/lib/progress'
import { setActiveProfileId } from '../src/lib/profile'
import {
  flushProgressOnHide,
  hydrateProgress,
  isProgressDirty,
  loginAndHydrate,
  logoutAndFlush,
  markProgressSynced,
  mergeProgress,
  type SyncApi,
} from '../src/lib/sync'

const user = { id: 'u1', email: 'learner@example.com' }
const profile = 'user:u1'

function makeApi(overrides: Partial<SyncApi> = {}): SyncApi {
  return {
    getSession: async () => user,
    signup: async () => ({ user }),
    login: async () => ({ user }),
    logout: async () => {},
    getProgress: async () => ({ progress: null, updatedAt: null }),
    putProgress: async () => ({ updatedAt: new Date().toISOString() }),
    ...overrides,
  }
}

beforeEach(() => {
  window.localStorage.clear()
  setActiveProfileId('guest')
})

afterEach(() => {
  window.localStorage.clear()
  setActiveProfileId('guest')
})

describe('mergeProgress', () => {
  const base = defaultProgress()

  it('keeps the newer local side and unions lessons', () => {
    const local = {
      ...base,
      completedLessons: ['m3-l1', 'm3-l2'],
      stamps: ['lesson:m3-l1'],
    }
    const server = {
      ...base,
      completedLessons: ['m3-l1'],
      stamps: ['lesson:m3-l1', 'lesson:m3-l0'],
    }
    const merged = mergeProgress(
      local,
      '2026-12-20T10:00:00.000Z',
      server,
      '2026-12-20T09:00:00.000Z',
    )
    expect(merged.progress.completedLessons).toEqual(['m3-l1', 'm3-l2'])
    expect(merged.progress.stamps).toEqual([
      'lesson:m3-l1',
      'lesson:m3-l0',
    ])
    expect(merged.uploadNeeded).toBe(true)
  })

  it('does not clobber a newer local edit with an older server copy', () => {
    const local = {
      ...base,
      items: {
        a: { box: 3, due: '2026-12-25T00:00:00.000Z', mistakes: 0 },
      },
    }
    const server = {
      ...base,
      items: {
        a: { box: 1, due: '2026-12-21T00:00:00.000Z', mistakes: 1 },
      },
    }
    const merged = mergeProgress(
      local,
      '2026-12-20T12:00:00.000Z',
      server,
      '2026-12-20T11:00:00.000Z',
    )
    expect(merged.progress.items.a.box).toBe(3)
  })

  it('takes newer server items but keeps a local-only lesson', () => {
    const local = { ...base, completedLessons: ['m3-l1'] }
    const server = {
      ...base,
      completedLessons: ['m3-l2'],
      items: {
        b: { box: 2, due: '2026-12-24T00:00:00.000Z', mistakes: 0 },
      },
    }
    const merged = mergeProgress(
      local,
      '2026-12-20T10:00:00.000Z',
      server,
      '2026-12-20T11:00:00.000Z',
    )
    expect(merged.progress.completedLessons).toEqual(['m3-l2', 'm3-l1'])
    expect(merged.progress.items.b.box).toBe(2)
    expect(merged.uploadNeeded).toBe(true)
  })
})

describe('dirty flag and hydration', () => {
  it('marks a signed-in profile dirty on save and clears it after sync', () => {
    expect(isProgressDirty(profile)).toBe(false)
    saveProgress(
      { ...defaultProgress(), completedLessons: ['m3-l1'] },
      undefined,
      profile,
    )
    expect(isProgressDirty(profile)).toBe(true)
    markProgressSynced(profile, '2026-12-20T10:00:00.000Z')
    expect(isProgressDirty(profile)).toBe(false)
  })

  it('hydrates and merges a newer local cache at login', async () => {
    setActiveProfileId(profile)
    window.localStorage.setItem(
      'gezellig.progress.v1:user:u1',
      JSON.stringify({ ...defaultProgress(), completedLessons: ['m3-l2'] }),
    )
    window.localStorage.setItem(
      'gezellig.progress.v1:user:u1:meta',
      JSON.stringify({
        updatedAt: '2026-12-20T12:00:00.000Z',
        dirty: true,
      }),
    )

    let uploaded: unknown = null
    const api = makeApi({
      getProgress: async () => ({
        progress: { ...defaultProgress(), completedLessons: ['m3-l1'] },
        updatedAt: '2026-12-20T09:00:00.000Z',
      }),
      putProgress: async (progress) => {
        uploaded = progress
        return { updatedAt: '2026-12-20T12:30:00.000Z' }
      },
    })

    const result = await hydrateProgress(api)
    expect(result.status).toBe('synced')
    const saved = loadProgress(undefined, profile)
    expect(saved.completedLessons).toEqual(['m3-l2', 'm3-l1'])
    expect((uploaded as { completedLessons: string[] }).completedLessons).toEqual(
      ['m3-l2', 'm3-l1'],
    )
    expect(isProgressDirty(profile)).toBe(false)
  })

  it('stays on guest without any network call', async () => {
    let calls = 0
    const api = makeApi({
      getSession: async () => {
        calls++
        return user
      },
    })
    expect(await hydrateProgress(api)).toEqual({ status: 'guest' })
    expect(calls).toBe(0)
  })

  it('falls back to guest on a 401 and keeps the local cache', async () => {
    setActiveProfileId(profile)
    window.localStorage.setItem(
      'gezellig.progress.v1:user:u1',
      JSON.stringify({ ...defaultProgress(), completedLessons: ['m3-l1'] }),
    )
    const api = makeApi({
      getSession: async () => {
        const { ApiError } = await import('../src/lib/sync')
        throw new ApiError(401, 'unauthorized')
      },
    })
    expect((await hydrateProgress(api)).status).toBe('guest')
    expect(window.localStorage.getItem('gezellig.profile.v1')).toBeNull()
    expect(
      window.localStorage.getItem('gezellig.progress.v1:user:u1'),
    ).not.toBeNull()
  })
})

describe('logout flush', () => {
  it('uploads dirty progress before ending the session, then keeps the cache', async () => {
    const order: string[] = []
    const api = makeApi({
      putProgress: async () => {
        order.push('put')
        return { updatedAt: '2026-12-20T13:00:00.000Z' }
      },
      logout: async () => {
        order.push('logout')
      },
    })

    await loginAndHydrate('learner@example.com', 'password123', api)
    expect(window.localStorage.getItem('gezellig.profile.v1')).toBe(profile)
    saveProgress(
      { ...defaultProgress(), completedLessons: ['m3-l1'] },
      undefined,
      profile,
    )
    expect(isProgressDirty(profile)).toBe(true)

    await logoutAndFlush(api)
    expect(order).toEqual(['put', 'logout'])
    expect(window.localStorage.getItem('gezellig.profile.v1')).toBeNull()
    expect(
      window.localStorage.getItem('gezellig.progress.v1:user:u1'),
    ).not.toBeNull()
    expect(isProgressDirty(profile)).toBe(false)
  })

  it('still logs out when the flush fails', async () => {
    let loggedOut = false
    const api = makeApi({
      putProgress: async () => {
        throw new Error('offline')
      },
      logout: async () => {
        loggedOut = true
      },
    })

    await loginAndHydrate('learner@example.com', 'password123', api)
    saveProgress(
      { ...defaultProgress(), completedLessons: ['m3-l1'] },
      undefined,
      profile,
    )
    await logoutAndFlush(api, 50)
    expect(loggedOut).toBe(true)
    expect(isProgressDirty(profile)).toBe(true)
  })
})

describe('pagehide flush', () => {
  it('sends a beacon with the local progress when signed in and dirty', async () => {
    const api = makeApi()
    await loginAndHydrate('learner@example.com', 'password123', api)
    saveProgress(
      { ...defaultProgress(), completedLessons: ['m3-l1'] },
      undefined,
      profile,
    )

    const beacon = vi.fn(() => true)
    const original = navigator.sendBeacon
    Object.defineProperty(navigator, 'sendBeacon', {
      value: beacon,
      configurable: true,
      writable: true,
    })
    try {
      expect(flushProgressOnHide()).toBe(true)
      expect(beacon).toHaveBeenCalledTimes(1)
      const [url, blob] = beacon.mock.calls[0] as unknown as [string, Blob]
      expect(url).toBe('/api/progress')
      expect(await blob.text()).toContain('m3-l1')
    } finally {
      Object.defineProperty(navigator, 'sendBeacon', {
        value: original,
        configurable: true,
        writable: true,
      })
      await logoutAndFlush(api)
    }
  })

  it('does nothing for a guest', () => {
    expect(flushProgressOnHide()).toBe(false)
  })
})
