import type { CaptureGroup, ExplainedToken, RegexMatch, Result } from '../types'

export const SUPPORTED_FLAGS = ['g', 'i', 'm', 's'] as const
const MAX_MATCHES = 1000

/** Keep only supported flags, once each, in a fixed order. */
export function cleanFlags(flags: string): string {
  return SUPPORTED_FLAGS.filter((flag) => flags.includes(flag)).join('')
}

export function compileRegex(pattern: string, flags: string): Result<RegExp> {
  try {
    return { ok: true, value: new RegExp(pattern, cleanFlags(flags)) }
  } catch (error) {
    // Invalid syntax such as "(" makes the RegExp constructor throw
    const message = error instanceof Error ? error.message : 'Invalid regular expression'
    return { ok: false, error: message }
  }
}

export function findMatches(pattern: string, flags: string, text: string): Result<RegexMatch[]> {
  if (pattern === '') return { ok: true, value: [] }

  const compiled = compileRegex(pattern, flags)
  if (!compiled.ok) return compiled

  // "d" asks JavaScript to record where each capture group starts and ends
  const regex = new RegExp(pattern, compiled.value.flags + 'd')
  const names = groupNames(pattern)
  const matches: RegexMatch[] = []

  if (regex.global) {
    // matchAll also steps forward safely after empty matches, so it cannot loop forever
    for (const found of text.matchAll(regex)) {
      matches.push(toMatch(found, names))
      if (matches.length >= MAX_MATCHES) break
    }
  } else {
    const found = regex.exec(text)
    if (found) matches.push(toMatch(found, names))
  }

  return { ok: true, value: matches }
}

function toMatch(found: RegExpExecArray, names: (string | null)[]): RegexMatch {
  const indices = found.indices!           // present because we added "d"
  const groups: CaptureGroup[] = []

  // Position 0 is the whole match, so capture groups start at 1
  for (let i = 1; i < found.length; i++) {
    groups.push({
      label: names[i - 1] ?? String(i),
      value: found[i] ?? null,
      start: indices[i]?.[0] ?? null,
      end: indices[i]?.[1] ?? null,
    })
  }

  return { value: found[0], start: found.index, end: found.index + found[0].length, groups }
}

/**
 * List capture groups in order: the name, or null if unnamed.
 * JavaScript numbers groups by the position of their "(", so we read left to right.
 * Escapes and [...] sets are matched too, so a "(" inside them is skipped.
 */
function groupNames(pattern: string): (string | null)[] {
  const scanner = /\\.|\[(?:\\.|[^\]\\])*\]|\((?:\?<([^=!>][^>]*)>|(?!\?))/g

  return [...pattern.matchAll(scanner)]
    .filter((found) => found[0].startsWith('('))
    .map((found) => found[1] ?? null)
}

// ---------- Plain-English explainer ----------

interface Rule {
  pattern: RegExp                                   // "y" = must match exactly here
  explain: (token: string, flags: string) => string
}

const ESCAPES: Record<string, string> = {
  d: 'any digit (0-9)',
  D: 'any character that is not a digit',
  w: 'a word character (letter, digit or _)',
  W: 'any character that is not a word character',
  s: 'any whitespace (space, tab, newline)',
  S: 'any character that is not whitespace',
  b: 'a word boundary (start or end of a word)',
  B: 'a position that is not a word boundary',
  n: 'a newline',
  t: 'a tab',
  r: 'a carriage return',
}

const SYMBOLS: Record<string, (flags: string) => string> = {
  '^': (f) => (f.includes('m') ? 'start of a line' : 'start of the text'),
  $: (f) => (f.includes('m') ? 'end of a line' : 'end of the text'),
  '.': (f) => (f.includes('s') ? 'any character, including newlines' : 'any character except a newline'),
  '|': () => 'OR: match the left side or the right side',
  ')': () => 'end of group',
}

const GROUPS: Record<string, string> = {
  '(': 'start of a capture group (remembers what it matches)',
  '(?:': 'start of a non-capturing group (groups without remembering)',
  '(?=': 'lookahead: what follows must match',
  '(?!': 'negative lookahead: what follows must not match',
  '(?<=': 'lookbehind: what comes before must match',
  '(?<!': 'negative lookbehind: what comes before must not match',
}

// Order matters: the first rule that fits wins
const RULES: Rule[] = [
  {
    pattern: /\[(?:\\.|[^\]\\])*\]/y,
    explain: (t) =>
      t.startsWith('[^')
        ? `any one character NOT in this set: ${t.slice(2, -1)}`
        : `any one character from this set: ${t.slice(1, -1)}`,
  },
  {
    pattern: /\(\?<[^=!>][^>]*>/y,
    explain: (t) => `start of a capture group named "${t.slice(3, -1)}"`,
  },
  { pattern: /\((?:\?(?::|=|!|<=|<!))?/y, explain: (t) => GROUPS[t] },
  {
    pattern: /(?:[*+?]|\{\d+(?:,\d*)?\})\??/y,
    explain: describeQuantifier,
  },
  {
    pattern: /\\(?:k<[^>]+>|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[\s\S])/y,
    explain: describeEscape,
  },
  { pattern: /[\^$.|)]/y, explain: (t, flags) => SYMBOLS[t](flags) },
  { pattern: /[\s\S]/y, explain: (t) => `the character "${t}"` },
]

function describeQuantifier(token: string): string {
  const lazy = token.length > 1 && token.endsWith('?')
  const core = lazy ? token.slice(0, -1) : token
  let meaning: string

  if (core === '*') meaning = 'zero or more times'
  else if (core === '+') meaning = 'one or more times'
  else if (core === '?') meaning = 'optionally (zero or one time)'
  else {
    const [min, max] = core.slice(1, -1).split(',')
    if (max === undefined) meaning = `exactly ${min} times`
    else if (max === '') meaning = `${min} or more times`
    else meaning = `between ${min} and ${max} times`
  }

  return `repeat the previous item ${meaning}${lazy ? ', as few as possible' : ''}`
}

function describeEscape(token: string): string {
  const rest = token.slice(1)
  if (rest.startsWith('k<')) return `the same text as group "${rest.slice(2, -1)}"`
  if (/^[1-9]$/.test(rest)) return `the same text as group ${rest}`
  if (/^[xu][0-9a-fA-F]+$/.test(rest)) return `the character with hex code ${rest.slice(1)}`
  return ESCAPES[rest] ?? `the character "${rest}" (taken literally)`
}

export function explainRegex(pattern: string, flags = ''): ExplainedToken[] {
  // Only explain patterns JavaScript accepts
  if (!compileRegex(pattern, flags).ok) return []

  const tokens: ExplainedToken[] = []
  let position = 0

  while (position < pattern.length) {
    for (const rule of RULES) {
      rule.pattern.lastIndex = position
      const found = rule.pattern.exec(pattern)
      if (!found) continue

      tokens.push({ token: found[0], meaning: rule.explain(found[0], flags) })
      position += found[0].length
      break
    }
  }

  return tokens
}