export type Mode = 'regex' | 'cron'

/** Either success with a value, or failure with a message. Never both. */
export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string }

export interface CaptureGroup {
  label: string          // "1", "2", or the name in (?<name>...)
  value: string | null   // null when the group did not take part in the match
  start: number | null
  end: number | null
}

export interface RegexMatch {
  value: string
  start: number          // index of the first matched character
  end: number            // index just AFTER the last matched character
  groups: CaptureGroup[]
}

export interface ExplainedToken {
  token: string
  meaning: string
}

export interface CronField {
  label: string
  value: string
  allowed: string
  meaning: string
}

export interface CronRun {
  iso: string
  local: string
  utc: string
}

export interface CronDetails {
  sentence: string
  fields: CronField[]
  runs: CronRun[]
  warning: string | null
}

export interface UrlState {
  mode: Mode
  expr: string
  flags: string
  text: string
}

export interface TestCase {
  id: string
  text: string
  expect: 'match' | 'no-match'
}

/** Everything needed to restore a regex or cron setup. */
export interface PresetData extends UrlState {
  cases: TestCase[]
}

export interface Preset extends PresetData {
  id: string
  name: string
}

export interface RegexJob {
  pattern: string
  flags: string
  text: string
  samples: string[]
}

export interface RegexJobOutput {
  matches: Result<RegexMatch[]>
  samples: boolean[]
}
