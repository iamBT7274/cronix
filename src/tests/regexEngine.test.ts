import { describe, expect, it } from 'vitest'
import { cleanFlags, compileRegex, explainRegex, findMatches } from '../utils/regexEngine'

/** Fail loudly if matching returned an error, otherwise hand back the matches. */
function matchesOf(pattern: string, flags: string, text: string) {
  const result = findMatches(pattern, flags, text)
  if (!result.ok) throw new Error(result.error)
  return result.value
}

describe('compileRegex', () => {
  it('accepts a valid pattern', () => {
    expect(compileRegex('a+', 'g').ok).toBe(true)
  })

  it.each(['(', '[a-', '*a', 'a{2,1}', '(?<n>a)(?<n>b)'])('rejects %s without throwing', (pattern) => {
    expect(compileRegex(pattern, '').ok).toBe(false)
  })

  it('drops unknown and repeated flags', () => {
    expect(cleanFlags('zggsi')).toBe('gis')
  })
})

describe('findMatches', () => {
  it('returns every match with g and only the first without', () => {
    expect(matchesOf('a', 'g', 'banana')).toHaveLength(3)
    expect(matchesOf('a', '', 'banana')).toHaveLength(1)
  })

  it('respects the i, m and s flags', () => {
    expect(matchesOf('abc', 'i', 'ABC')).toHaveLength(1)
    expect(matchesOf('^b$', 'm', 'a\nb')).toHaveLength(1)
    expect(matchesOf('a.b', 's', 'a\nb')).toHaveLength(1)
    expect(matchesOf('a.b', '', 'a\nb')).toHaveLength(0)
  })

  it('records group positions, names and unused groups', () => {
    const [match] = matchesOf('(a)(x)?(?<last>b)', 'g', '_ab')
    expect(match.groups).toEqual([
      { label: '1', value: 'a', start: 1, end: 2 },
      { label: '2', value: null, start: null, end: null },
      { label: 'last', value: 'b', start: 2, end: 3 },
    ])
  })

  it('names the correct group when groups are nested', () => {
    const [match] = matchesOf('((?<inner>a))', '', 'a')
    expect(match.groups.map((g) => g.label)).toEqual(['1', 'inner'])
  })

  it('handles empty matches without looping forever', () => {
    expect(matchesOf('x*', 'g', 'ab').map((m) => m.start)).toEqual([0, 1, 2])
  })

  it('caps very large result sets', () => {
    expect(matchesOf('a', 'g', 'a'.repeat(5000))).toHaveLength(1000)
  })

  it('returns nothing for an empty pattern', () => {
    expect(matchesOf('', 'g', 'abc')).toEqual([])
  })
})

describe('explainRegex', () => {
  it('splits a pattern into tokens', () => {
    const tokens = explainRegex('^(?:a|b)[^0-9]{2,}?\\.$').map((t) => t.token)
    expect(tokens).toEqual(['^', '(?:', 'a', '|', 'b', ')', '[^0-9]', '{2,}?', '\\.', '$'])
  })

  it('changes its wording with the flags', () => {
    expect(explainRegex('^')[0].meaning).toBe('start of the text')
    expect(explainRegex('^', 'm')[0].meaning).toBe('start of a line')
  })

  it('explains nothing for an invalid pattern', () => {
    expect(explainRegex('(')).toEqual([])
  })
})
