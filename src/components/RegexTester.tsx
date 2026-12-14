import { useMemo, useRef } from 'react'
import { CHEAT_SHEET } from '../data/cheatSheet'
import { REGEX_EXAMPLES, type RegexExample } from '../data/presets'
import { useRegexJob } from '../hooks/useRegexJob'
import type { TestCase } from '../types'
import { cleanFlags, compileRegex, explainRegex, SUPPORTED_FLAGS } from '../utils/regexEngine'
import { HighlightedText } from './HighlightedText'
import { MatchTable } from './MatchTable'
import { TestRunner } from './TestRunner'
import { Card, chipClass, inputClass } from './ui'

const FLAG_NAMES = { g: 'all matches', i: 'ignore case', m: 'multiline', s: 'dot matches newline' }

interface Props {
  expr: string
  flags: string
  text: string
  cases: TestCase[]
  onChange: (patch: { expr?: string; flags?: string; text?: string; cases?: TestCase[] }) => void
}

export function RegexTester({ expr, flags, text, cases, onChange }: Props) {
  const patternRef = useRef<HTMLInputElement>(null)

  // useMemo: recalculate only when the pattern or flags change
  const compiled = useMemo(() => compileRegex(expr, flags), [expr, flags])
  const tokens = useMemo(() => explainRegex(expr, flags), [expr, flags])

  const { finished, isCurrent } = useRegexJob({
    pattern: expr,
    flags,
    text,
    samples: cases.map((c) => c.text),
  })

  const output = finished?.output
  const matches = output?.matches.ok ? output.matches.value : []
  const stopped = isCurrent && finished?.output === null
  const results = isCurrent && output && compiled.ok && expr !== '' ? output.samples : null

  function toggleFlag(flag: string) {
    const next = flags.includes(flag) ? flags.replace(flag, '') : flags + flag
    onChange({ flags: cleanFlags(next) })
  }

  function insert(token: string) {
    const input = patternRef.current
    const start = input?.selectionStart ?? expr.length
    const end = input?.selectionEnd ?? expr.length
    onChange({ expr: expr.slice(0, start) + token + expr.slice(end) })

    // Wait for React to update the input, then put the cursor after the token
    requestAnimationFrame(() => {
      input?.focus()
      input?.setSelectionRange(start + token.length, start + token.length)
    })
  }

  const load = (example: RegexExample) =>
    onChange({ expr: example.expr, flags: example.flags, text: example.text, cases: example.cases })

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <Card title="Pattern">
          <div className="flex items-center gap-1 font-mono text-slate-400">
            <span>/</span>
            <input
              ref={patternRef}
              aria-label="Regular expression"
              spellCheck={false}
              className={inputClass}
              value={expr}
              onChange={(e) => onChange({ expr: e.target.value })}
            />
            <span>/{flags}</span>
          </div>

          {!compiled.ok && (
            <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2 text-sm text-rose-700">
              {compiled.error}
            </p>
          )}
          {compiled.ok && expr !== '' && (
            <span className="mt-2 inline-block rounded bg-emerald-100 px-2 text-xs font-medium text-emerald-800">
              Valid pattern
            </span>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {SUPPORTED_FLAGS.map((flag) => (
              <button
                key={flag}
                type="button"
                aria-pressed={flags.includes(flag)}
                className={
                  flags.includes(flag)
                    ? 'cursor-pointer rounded-md border border-slate-900 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white'
                    : chipClass
                }
                onClick={() => toggleFlag(flag)}
              >
                <span className="font-mono">{flag}</span> {FLAG_NAMES[flag]}
              </button>
            ))}
          </div>
        </Card>

        <Card title="Test text">
          <textarea
            aria-label="Test text"
            spellCheck={false}
            rows={6}
            className={inputClass}
            value={text}
            onChange={(e) => onChange({ text: e.target.value })}
          />
        </Card>

        <Card title="Quick examples">
          <div className="flex flex-wrap gap-2">
            {REGEX_EXAMPLES.map((example) => (
              <button key={example.name} type="button" className={chipClass} onClick={() => load(example)}>
                {example.name}
              </button>
            ))}
          </div>
        </Card>

        <Card title="Cheat sheet (click to insert)">
          <div className="flex flex-wrap gap-2">
            {CHEAT_SHEET.map((item) => (
              <button key={item.token} type="button" className={chipClass} onClick={() => insert(item.token)}>
                <code className="font-bold">{item.token}</code> {item.label}
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="min-w-0 space-y-4">
        <Card
          title="Live matches"
          aside={<span className="text-xs text-slate-500">{matches.length} found</span>}
        >
          {stopped ? (
            <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              Matching was stopped: it took longer than 1 second or failed. Try simplifying nested
              repeats such as (a+)+.
            </p>
          ) : (
            <>
              <HighlightedText text={finished?.text ?? text} matches={matches} />
              <div className="mt-3"><MatchTable matches={matches} /></div>
            </>
          )}
        </Card>

        <Card title="Explanation">
          {tokens.length === 0 ? (
            <p className="text-sm text-slate-500">Enter a valid pattern to see it explained.</p>
          ) : (
            <ol className="max-h-64 space-y-1 overflow-auto text-sm">
              {tokens.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <code className="shrink-0 self-start rounded bg-slate-100 px-1.5 font-bold">{item.token}</code>
                  <span className="min-w-0 break-words">{item.meaning}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <TestRunner cases={cases} results={results} onChange={(next) => onChange({ cases: next })} />
      </div>
    </div>
  )
}
