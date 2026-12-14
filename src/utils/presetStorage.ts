import type { Preset } from '../types'
import { cleanFlags } from './regexEngine'

export const STORAGE_KEY = 'cronix.presets'

// Only the two methods we use, so tests can pass in a fake
type Store = Pick<Storage, 'getItem' | 'setItem'>

function isPreset(item: unknown): item is Preset {
  if (typeof item !== 'object' || item === null) return false
  const p = item as Record<string, unknown>

  return (
    ['id', 'name', 'expr', 'flags', 'text'].every((field) => typeof p[field] === 'string') &&
    (p.mode === 'regex' || p.mode === 'cron') &&
    Array.isArray(p.cases) &&
    p.cases.every(
      (c) => typeof c?.id === 'string' && typeof c?.text === 'string' &&
        (c.expect === 'match' || c.expect === 'no-match'),
    )
  )
}

// "getStore" is a function because merely touching localStorage can throw
export function loadPresets(getStore: () => Store = () => localStorage): Preset[] {
  try {
    const data: unknown = JSON.parse(getStore().getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(data)) return []
    return data.filter(isPreset).map((p) => ({ ...p, flags: cleanFlags(p.flags) }))
  } catch {
    return []   // blocked storage or damaged JSON
  }
}

/** Returns false if the browser refused (storage full or blocked). */
export function savePresets(presets: Preset[], getStore: () => Store = () => localStorage): boolean {
  try {
    getStore().setItem(STORAGE_KEY, JSON.stringify(presets))
    return true
  } catch {
    return false
  }
}
