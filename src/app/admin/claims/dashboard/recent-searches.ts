/**
 * "Recent" chips under the dashboard search box.
 * Kept in the browser's localStorage (like PHP's $_COOKIE, but only on this computer).
 */

const STORAGE_KEY = 'claims-recent-searches'
const MAX_RECENT = 4

/** Reads the saved searches, newest first. Never throws: bad or blocked storage gives []. */
export function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT)
      : []
  } catch {
    return []
  }
}

/** Puts a term first, removes an older copy of it, keeps only the latest few. Returns the new list. */
export function rememberSearch(term: string): string[] {
  const clean = term.trim()
  if (!clean) return readRecentSearches()

  const next = [clean, ...readRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase())]
    .slice(0, MAX_RECENT)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage full or blocked: the chips just will not persist.
  }
  return next
}
