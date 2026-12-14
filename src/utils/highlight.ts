import type { RegexMatch } from '../types'

export interface Segment {
  text: string
  match: number | null   // which match covers this piece
  inGroup: boolean       // also inside a capture group?
  emptyMatch: boolean    // a zero-length match sits just before this piece
}

/** Cut the text at every match and group edge, so each piece has one style. */
export function buildSegments(text: string, matches: RegexMatch[]): Segment[] {
  const cuts = new Set([0, text.length])
  const empties = new Set<number>()

  for (const match of matches) {
    cuts.add(match.start).add(match.end)
    if (match.start === match.end) empties.add(match.start)
    for (const group of match.groups) {
      if (group.start !== null && group.end !== null) cuts.add(group.start).add(group.end)
    }
  }

  const points = [...cuts].sort((a, b) => a - b)

  return points.flatMap((start, i) => {
    const end = points[i + 1] ?? start
    const emptyMatch = empties.has(start)
    if (end === start && !emptyMatch) return []

    const index = matches.findIndex((m) => m.start <= start && end <= m.end && m.end > m.start)
    const inGroup = index >= 0 && matches[index].groups.some(
      (g) => g.start !== null && g.end !== null && g.start <= start && end <= g.end,
    )

    return [{ text: text.slice(start, end), match: index >= 0 ? index : null, inGroup, emptyMatch }]
  })
}
