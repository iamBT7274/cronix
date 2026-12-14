/** Always give back exactly five values, filling gaps with "*". */
export function splitCron(expression: string): string[] {
  const values = expression.trim().split(/\s+/).filter(Boolean)
  return Array.from({ length: 5 }, (_, i) => values[i] ?? '*')
}

export function replaceCronField(expression: string, index: number, value: string): string {
  return splitCron(expression).map((old, i) => (i === index ? value : old)).join(' ')
}
