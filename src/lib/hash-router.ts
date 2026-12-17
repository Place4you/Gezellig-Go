import { useSyncExternalStore } from 'react'

export type Route = {
  path: string
  segments: string[]
}

/**
 * Parses a location hash into a route. Hash routing works on any static
 * host (Netlify, GitHub Pages) without server rewrites, so deep links keep
 * working after a reload.
 */
export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '').split('?')[0]
  const segments = raw
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => decodeURIComponent(segment))
  return { path: `/${segments.join('/')}`, segments }
}

export function navigate(to: string): void {
  window.location.hash = to.startsWith('/') ? to : `/${to}`
}

function subscribe(callback: () => void): () => void {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function getSnapshot(): string {
  return window.location.hash
}

export function useHashRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getSnapshot)
  return parseHash(hash)
}
