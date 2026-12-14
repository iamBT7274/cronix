import { describe, expect, it } from 'vitest'
import { REGEX_EXAMPLES } from '../data/presets'
import { replaceCronField } from '../utils/cronFields'
import { buildSegments } from '../utils/highlight'
import { loadPresets, savePresets } from '../utils/presetStorage'
import { runRegexJob } from '../utils/regexJob'

function fakeStore(initial: string | null = null) {
  let saved = initial
  return () => ({ getItem: () => saved, setItem: (_: string, value: string) => { saved = value } })
}

describe('UI helpers', () => {
  it.each(REGEX_EXAMPLES)('example "$name" passes its own test cases', (example) => {
    const { samples } = runRegexJob({
      pattern: example.expr,
      flags: example.flags,
      text: example.text,
      samples: example.cases.map((c) => c.text),
    })
    expect(samples).toEqual(example.cases.map((c) => c.expect === 'match'))
  })

  it('splits text into highlighted pieces without losing characters', () => {
    const { matches } = runRegexJob({ pattern: 'a(b)', flags: 'g', text: 'xaby', samples: [] })
    const segments = buildSegments('xaby', matches.ok ? matches.value : [])
    expect(segments.map((s) => [s.text, s.match, s.inGroup])).toEqual([
      ['x', null, false], ['a', 0, false], ['b', 0, true], ['y', null, false],
    ])
  })

  it('saves and reloads presets', () => {
    const store = fakeStore()
    const preset = { id: '1', name: 'n', mode: 'cron' as const, expr: '* * * * *', flags: '', text: '', cases: [] }
    expect(savePresets([preset], store)).toBe(true)
    expect(loadPresets(store)).toEqual([preset])
  })

  it('ignores damaged storage', () => {
    expect(loadPresets(fakeStore('not json'))).toEqual([])
    expect(loadPresets(fakeStore('[{"id":1}]'))).toEqual([])
  })

  it('replaces one cron field', () => {
    expect(replaceCronField('0 9', 4, '1-5')).toBe('0 9 * * 1-5')
  })
})
