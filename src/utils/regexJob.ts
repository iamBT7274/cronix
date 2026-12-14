import type { RegexJob, RegexJobOutput } from '../types'
import { compileRegex, findMatches } from './regexEngine'

/** All the potentially slow regex work, in one pure function. */
export function runRegexJob({ pattern, flags, text, samples }: RegexJob): RegexJobOutput {
  // Without "g", test() always starts from the beginning of the string
  const compiled = compileRegex(pattern, flags.replace('g', ''))

  return {
    matches: findMatches(pattern, flags, text),
    samples: compiled.ok ? samples.map((sample) => compiled.value.test(sample)) : [],
  }
}
