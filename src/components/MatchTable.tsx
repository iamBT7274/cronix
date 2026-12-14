import type { RegexMatch } from '../types'

const SHOWN = 50

export function MatchTable({ matches }: { matches: RegexMatch[] }) {
  if (matches.length === 0) return <p className="text-sm text-slate-500">No matches yet.</p>

  return (
    <div className="max-h-64 overflow-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-slate-500">
          <tr>
            <th className="py-1 pr-3">#</th>
            <th className="pr-3">Match</th>
            <th className="pr-3">Position</th>
            <th>Capture groups</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {matches.slice(0, SHOWN).map((match, i) => (
            <tr key={i} className="border-t border-slate-100 align-top">
              <td className="py-1 pr-3">{i + 1}</td>
              <td className="pr-3 break-all">{match.value || '(empty)'}</td>
              <td className="pr-3 whitespace-nowrap">{match.start}–{match.end}</td>
              <td>
                {match.groups.length === 0 && '—'}
                {match.groups.map((group) => (
                  <span key={group.label} className="mr-1 mb-1 inline-block rounded bg-amber-100 px-1.5 break-all">
                    {group.label}: {group.value ?? '(not used)'}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {matches.length > SHOWN && (
        <p className="mt-2 text-xs text-slate-500">Showing the first {SHOWN} of {matches.length}.</p>
      )}
    </div>
  )
}
