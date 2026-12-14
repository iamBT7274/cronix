import type { Mode, UrlState } from '../types'
import { cleanFlags } from './regexEngine'

const MAX_EXPR = 500
const MAX_TEXT = 2000

export const DEFAULT_STATE: UrlState = {
  mode: 'regex',
  expr: '\\b\\w+@\\w+\\.\\w+\\b',
  flags: 'g',
  text: 'Contact: dev@example.com, admin@test.org',
}

export const DEFAULT_CRON = '*/15 * * * *'

/** Build the "?mode=...&expr=..." part of a link. */
export function encodeState(state: UrlState): string {
  const params = new URLSearchParams({ mode: state.mode, expr: state.expr })

  if (state.mode === 'regex') {
    params.set('flags', cleanFlags(state.flags))
    // Very long links break in chat apps and some servers, so leave long text out
    if (state.text.length <= MAX_TEXT) params.set('text', state.text)
  }

  return `?${params.toString()}`
}

/** Read a query string. Anyone can edit a URL, so trust nothing in it. */
export function decodeState(search: string): UrlState {
  const params = new URLSearchParams(search)
  const mode: Mode = params.get('mode') === 'cron' ? 'cron' : 'regex'
  const fallbackExpr = mode === 'cron' ? DEFAULT_CRON : DEFAULT_STATE.expr

  // "??" falls back only when a value is MISSING, so an empty string is kept
  return {
    mode,
    expr: (params.get('expr') ?? fallbackExpr).slice(0, MAX_EXPR),
    flags: cleanFlags(params.get('flags') ?? DEFAULT_STATE.flags),
    text: (params.get('text') ?? DEFAULT_STATE.text).slice(0, MAX_TEXT),
  }
}

export function isTextTooLongToShare(text: string): boolean {
  return text.length > MAX_TEXT
}
