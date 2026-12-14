import type { TestCase } from '../types'

export interface RegexExample {
  name: string
  expr: string
  flags: string
  text: string
  cases: TestCase[]
}

const yes = (id: string, text: string): TestCase => ({ id, text, expect: 'match' })
const no = (id: string, text: string): TestCase => ({ id, text, expect: 'no-match' })

export const REGEX_EXAMPLES: RegexExample[] = [
  {
    name: 'Email',
    expr: '\\b[\\w.+-]+@[\\w-]+\\.[\\w.]+\\b',
    flags: 'g',
    text: 'Contact: dev@example.com, admin@test.org',
    cases: [yes('e1', 'ann@mail.com'), no('e2', 'ann@mail'), no('e3', 'hello')],
  },
  {
    name: 'Date',
    expr: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})',
    flags: 'g',
    text: 'Start: 2026-12-14, end: 2027-01-05',
    cases: [yes('d1', '2026-12-14'), no('d2', '14/12/2026')],
  },
  {
    name: 'Hex colour',
    expr: '^#(?:[0-9a-f]{3}){1,2}$',
    flags: 'gim',
    text: '#fff\n#1e293b\n#12\nblue',
    cases: [yes('h1', '#FFF'), yes('h2', '#1e293b'), no('h3', '#12')],
  },
]

export const CRON_EXAMPLES = [
  { name: 'Every 15 min', expr: '*/15 * * * *' },
  { name: 'Hourly', expr: '0 * * * *' },
  { name: 'Daily midnight', expr: '0 0 * * *' },
  { name: 'Weekdays 9 AM', expr: '0 9 * * 1-5' },
  { name: 'Sundays 6 PM', expr: '0 18 * * 0' },
  { name: '1st of month', expr: '0 0 1 * *' },
]

// Quick values for each of the five cron fields
export const FIELD_CHOICES = [
  ['*', '*/5', '*/15', '0', '30'],
  ['*', '*/2', '0', '9', '9-17'],
  ['*', '1', '15', '1-7'],
  ['*', '1', '1-3', '*/3'],
  ['*', '1-5', '6,0', '1'],
]
