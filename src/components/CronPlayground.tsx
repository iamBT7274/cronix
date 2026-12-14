import { useEffect, useMemo, useState } from 'react'
import { CRON_EXAMPLES, FIELD_CHOICES } from '../data/presets'
import { parseCron } from '../utils/cronEngine'
import { replaceCronField, splitCron } from '../utils/cronFields'
import { Card, chipClass, inputClass } from './ui'

const LABELS = ['Minute', 'Hour', 'Day of month', 'Month', 'Day of week']
const LOCAL_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

export function CronPlayground({ expr, onChange }: { expr: string; onChange: (expr: string) => void }) {
  const [selected, setSelected] = useState(0)
  const [useUtc, setUseUtc] = useState(false)
  const [now, setNow] = useState(() => new Date())

  // Refresh the clock so "next runs" never goes stale
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const zone = useUtc ? 'UTC' : LOCAL_ZONE
  const result = useMemo(() => parseCron(expr, { now, timeZone: zone }), [expr, now, zone])
  const values = splitCron(expr)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <Card title="Cron expression">
          <input
            aria-label="Cron expression"
            spellCheck={false}
            className={`${inputClass} text-lg`}
            value={expr}
            onChange={(e) => onChange(e.target.value)}
          />
          {result.ok ? (
            <span className="mt-2 inline-block rounded bg-emerald-100 px-2 text-xs font-medium text-emerald-800">
              Valid schedule
            </span>
          ) : (
            <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{result.error}</p>
          )}
        </Card>

        <Card title="Fields (pick one, then a value)">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {LABELS.map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={selected === i}
                className={`cursor-pointer rounded-lg border p-2 text-center ${
                  selected === i ? 'border-slate-900 bg-slate-100' : 'border-slate-200'
                }`}
                onClick={() => setSelected(i)}
              >
                <span className="block font-mono text-sm font-bold break-all">{values[i]}</span>
                <span className="block text-xs text-slate-500">{label}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {FIELD_CHOICES[selected].map((choice) => (
              <button
                key={choice}
                type="button"
                className={`${chipClass} font-mono`}
                onClick={() => onChange(replaceCronField(expr, selected, choice))}
              >
                {choice}
              </button>
            ))}
          </div>

          {result.ok && (
            <p className="mt-3 text-sm">
              <strong>{result.value.fields[selected].label}</strong> (allowed{' '}
              {result.value.fields[selected].allowed}): {result.value.fields[selected].meaning}
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Symbols: * any · , list · - range · / step
          </p>
        </Card>

        <Card title="Common schedules">
          <div className="flex flex-wrap gap-2">
            {CRON_EXAMPLES.map((example) => (
              <button key={example.name} type="button" className={chipClass} onClick={() => onChange(example.expr)}>
                {example.name}
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="min-w-0 space-y-4">
        <Card title="In plain English">
          {result.ok ? (
            <>
              <p className="text-xl font-semibold">{result.value.sentence}</p>
              {result.value.warning && (
                <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-800">{result.value.warning}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Fix the expression to see its meaning.</p>
          )}
        </Card>

        <Card
          title="Next 10 runs"
          aside={
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" checked={useUtc} onChange={(e) => setUseUtc(e.target.checked)} />
              Schedule runs in UTC
            </label>
          }
        >
          <p className="mb-2 text-xs text-slate-500">Schedule time zone: {zone}</p>
          {result.ok ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs sm:text-sm">
                <thead className="text-slate-500">
                  <tr>
                    <th className="py-1 pr-3">Your time ({LOCAL_ZONE})</th>
                    <th>UTC</th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.runs.map((run) => (
                    <tr key={run.iso} className="border-t border-slate-100">
                      <td className="py-1 pr-3">{formatLocal(run.iso)}</td>
                      <td>{run.utc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No runs to show.</p>
          )}
        </Card>
      </div>
    </div>
  )
}

function formatLocal(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(iso))
}
