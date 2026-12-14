import { describe, expect, it } from 'vitest'
import type { UrlState } from '../types'
import { decodeState, DEFAULT_CRON, DEFAULT_STATE, encodeState } from '../utils/urlState'

describe('URL state', () => {
  it.each<UrlState>([
    { mode: 'regex', expr: '\\d+&=#?%', flags: 'gi', text: 'line 1\nline 2 + more' },
    { mode: 'regex', expr: '', flags: '', text: '' },
    { mode: 'regex', expr: 'ආයුබෝවන්|😀', flags: 'g', text: 'ආයුබෝවන් 😀' },
  ])('survives a round trip: $expr', (state) => {
    expect(decodeState(encodeState(state))).toEqual(state)
  })

  it('round-trips a cron expression without adding regex fields', () => {
    const link = encodeState({ mode: 'cron', expr: '*/5 9-17 * * 1-5', flags: 'g', text: 'x' })
    expect(link).not.toContain('text=')
    expect(decodeState(link)).toMatchObject({ mode: 'cron', expr: '*/5 9-17 * * 1-5' })
  })

  it('uses defaults for an empty address', () => {
    expect(decodeState('')).toEqual(DEFAULT_STATE)
    expect(decodeState('?mode=cron').expr).toBe(DEFAULT_CRON)
  })

  it('cleans up hostile values', () => {
    const state = decodeState(`?mode=hack&flags=gzzq&expr=${'a'.repeat(900)}`)
    expect(state.mode).toBe('regex')
    expect(state.flags).toBe('g')
    expect(state.expr).toHaveLength(500)
  })

  it('leaves very long text out of the link', () => {
    const link = encodeState({ ...DEFAULT_STATE, text: 'a'.repeat(3000) })
    expect(link).not.toContain('text=')
  })
})
