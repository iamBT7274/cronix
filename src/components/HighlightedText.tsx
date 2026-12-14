import type { RegexMatch } from '../types'
import { buildSegments } from '../utils/highlight'

export function HighlightedText({ text, matches }: { text: string; matches: RegexMatch[] }) {
  return (
    <pre className="max-h-64 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-sm break-words whitespace-pre-wrap">
      {buildSegments(text, matches).map((segment, i) => (
        <span key={i}>
          {segment.emptyMatch && <span className="border-l-2 border-amber-500" title="empty match" />}
          {segment.match === null ? (
            segment.text
          ) : (
            // Alternate shades so neighbouring matches stay distinguishable
            <mark
              className={
                segment.inGroup ? 'bg-amber-400' : segment.match % 2 ? 'bg-amber-100' : 'bg-amber-200'
              }
            >
              {segment.text}
            </mark>
          )}
        </span>
      ))}
    </pre>
  )
}
