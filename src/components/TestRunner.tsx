import { Plus, Trash2 } from 'lucide-react'
import type { TestCase } from '../types'
import { Card, chipClass, inputClass } from './ui'

interface Props {
  cases: TestCase[]
  results: boolean[] | null   // null while there is nothing to judge
  onChange: (cases: TestCase[]) => void
}

export function TestRunner({ cases, results, onChange }: Props) {
  // State is never edited in place: we build a new array each time
  const update = (id: string, patch: Partial<TestCase>) =>
    onChange(cases.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const passed = results
    ? cases.filter((c, i) => results[i] === (c.expect === 'match')).length
    : 0

  return (
    <Card
      title="Test cases"
      aside={results && <span className="text-xs text-slate-500">{passed}/{cases.length} passing</span>}
    >
      <ul className="space-y-2">
        {cases.map((testCase, i) => {
          const pass = results ? results[i] === (testCase.expect === 'match') : null

          return (
            <li key={testCase.id} className="flex flex-wrap items-center gap-2">
              <input
                aria-label={`Test string ${i + 1}`}
                className={`${inputClass} flex-1 basis-40`}
                value={testCase.text}
                onChange={(e) => update(testCase.id, { text: e.target.value })}
              />
              <select
                aria-label={`Expected result ${i + 1}`}
                className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
                value={testCase.expect}
                onChange={(e) => update(testCase.id, { expect: e.target.value as TestCase['expect'] })}
              >
                <option value="match">Match</option>
                <option value="no-match">No match</option>
              </select>
              <span
                className={`w-12 rounded-md py-1 text-center text-xs font-bold ${
                  pass === null
                    ? 'bg-slate-100 text-slate-500'
                    : pass ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}
              >
                {pass === null ? '—' : pass ? 'PASS' : 'FAIL'}
              </span>
              <button
                type="button"
                aria-label={`Delete test ${i + 1}`}
                className={chipClass}
                onClick={() => onChange(cases.filter((c) => c.id !== testCase.id))}
              >
                <Trash2 size={14} />
              </button>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className={`${chipClass} mt-3 inline-flex items-center gap-1`}
        onClick={() => onChange([...cases, { id: crypto.randomUUID(), text: '', expect: 'match' }])}
      >
        <Plus size={14} /> Add test case
      </button>
    </Card>
  )
}
