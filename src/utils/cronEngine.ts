import { CronExpressionParser } from 'cron-parser'
import type { CronDetails, CronField, CronRun, Result } from '../types'

interface FieldSpec {
  label: string
  unit: string
  min: number
  max: number
  names?: string[]   // names[0] stands for the value `min`
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const SPECS: FieldSpec[] = [
  { label: 'Minute', unit: 'minute', min: 0, max: 59 },
  { label: 'Hour', unit: 'hour', min: 0, max: 23 },
  { label: 'Day of month', unit: 'day', min: 1, max: 31 },
  { label: 'Month', unit: 'month', min: 1, max: 12, names: MONTHS },
  { label: 'Day of week', unit: 'weekday', min: 0, max: 7, names: DAYS },
]

// One list item: "*", "5", "1-5", "MON-FRI", each optionally followed by "/step"
const PART = /^(\*|(\d+|[a-z]{3})(-(\d+|[a-z]{3}))?)(\/\d+)?$/i

export interface CronOptions {
  now?: Date          // lets tests use a fixed "current time"
  timeZone?: string   // e.g. "Asia/Colombo" or "UTC"
  count?: number
}

export function parseCron(expression: string, options: CronOptions = {}): Result<CronDetails> {
  const {
    now = new Date(),
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
    count = 10,
  } = options

  const values = expression.trim().split(/\s+/).filter(Boolean)
  if (values.length !== 5) {
    return { ok: false, error: `Enter exactly 5 fields (you have ${values.length}), e.g. 0 9 * * 1-5` }
  }

  // Our own checks first, so we only accept syntax we can explain correctly
  for (const [i, value] of values.entries()) {
    const spec = SPECS[i]
    for (const part of value.split(',')) {
      if (!PART.test(part)) {
        return { ok: false, error: `${spec.label}: "${part}" is not supported` }
      }
      const step = part.split('/')[1]
      if (step !== undefined && (Number(step) < 1 || Number(step) > spec.max)) {
        return { ok: false, error: `${spec.label}: step must be between 1 and ${spec.max}` }
      }
    }
  }

  try {
    const interval = CronExpressionParser.parse(values.join(' '), { currentDate: now, tz: timeZone })
    const runs = interval.take(count).map((run) => formatRun(run.toDate(), timeZone))

    return {
      ok: true,
      value: {
        sentence: toSentence(values),
        fields: toFields(values),
        runs,
        warning: dayWarning(values),
      },
    }
  } catch (error) {
    // Out-of-range values and impossible dates (30 February) land here
    const message = error instanceof Error ? error.message : 'Invalid cron expression'
    return { ok: false, error: message }
  }
}

function formatRun(date: Date, timeZone: string): CronRun {
  const format = (zone: string) =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(date)

  return { iso: date.toISOString(), local: format(timeZone), utc: format('UTC') }
}

/** Turn a raw value like "1" or "MON" into "Monday". */
function nameOf(raw: string, spec: FieldSpec): string {
  if (!spec.names) return raw
  if (/^\d+$/.test(raw)) {
    // In the weekday field both 0 and 7 mean Sunday
    const index = (Number(raw) - spec.min) % spec.names.length
    return spec.names[index] ?? raw
  }
  return spec.names.find((n) => n.toUpperCase().startsWith(raw.toUpperCase())) ?? raw
}

function describePart(part: string, spec: FieldSpec): string {
  const [range, step] = part.split('/')
  const [from, to] = range.split('-')

  if (step) {
    const every = step === '1' ? `every ${spec.unit}` : `every ${step} ${spec.unit}s`
    if (range === '*') return every
    const end = to ?? String(spec.max)
    return `${every} from ${nameOf(from, spec)} through ${nameOf(end, spec)}`
  }
  if (range === '*') return `every ${spec.unit}`
  if (to) return `${nameOf(from, spec)} through ${nameOf(to, spec)}`
  return nameOf(from, spec)
}

function describeField(value: string, spec: FieldSpec): string {
  return joinWords(value.split(',').map((part) => describePart(part, spec)))
}

function joinWords(words: string[]): string {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

function toFields(values: string[]): CronField[] {
  return SPECS.map((spec, i) => ({
    label: spec.label,
    value: values[i],
    allowed: `${spec.min}-${spec.max}`,
    meaning: describeField(values[i], spec),
  }))
}

function describeTime(minute: string, hour: string): string {
  const isNumber = (v: string) => /^\d+$/.test(v)
  const isNumberList = (v: string) => v.split(',').every(isNumber)
  const pad = (v: string) => v.padStart(2, '0')

  if (isNumber(minute) && isNumberList(hour)) {
    return `At ${joinWords(hour.split(',').map((h) => `${pad(h)}:${pad(minute)}`))}`
  }

  let minuteText: string
  if (minute === '*') minuteText = 'Every minute'
  else if (isNumberList(minute)) minuteText = `At minute ${joinWords(minute.split(','))}`
  else minuteText = capitalise(describeField(minute, SPECS[0]))

  if (hour === '*') {
    return isNumberList(minute) ? `${minuteText} of every hour` : minuteText
  }
  if (hour.includes('/')) return `${minuteText}, ${describeField(hour, SPECS[1])}`
  return `${minuteText}, during hour(s) ${describeField(hour, SPECS[1])}`
}

function describeDays(dayOfMonth: string, weekday: string): string {
  const dayWord = dayOfMonth.includes('/') ? '' : 'day '
  const date = dayOfMonth === '*'
    ? ''
    : `on ${dayWord}${describeField(dayOfMonth, SPECS[2])} of the month`
  const day = weekday === '*' ? '' : `on ${describeField(weekday, SPECS[4])}`

  if (date && day) return `${date} or ${day}`   // cron uses OR here, not AND
  return date || day
}

function toSentence([minute, hour, dayOfMonth, month, weekday]: string[]): string {
  const parts = [describeTime(minute, hour), describeDays(dayOfMonth, weekday)]
  if (month !== '*') parts.push(`in ${describeField(month, SPECS[3])}`)
  return `${parts.filter(Boolean).join(', ')}.`
}

function dayWarning([, , dayOfMonth, , weekday]: string[]): string | null {
  if (dayOfMonth === '*' || weekday === '*') return null
  const base = 'Both day fields are set, so this runs when EITHER one matches.'
  return dayOfMonth.startsWith('*')
    ? `${base} Some systems (including common Linux cron) require BOTH when a field starts with *.`
    : base
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}