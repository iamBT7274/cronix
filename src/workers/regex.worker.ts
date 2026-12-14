// Runs on a background thread, so a slow pattern cannot freeze the page
import type { RegexJob } from '../types'
import { runRegexJob } from '../utils/regexJob'

self.onmessage = (event: MessageEvent<RegexJob>) => {
  self.postMessage({ type: 'done', output: runRegexJob(event.data) })
}

self.postMessage({ type: 'ready' })
