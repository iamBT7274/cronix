import { useEffect, useState } from 'react'
import type { RegexJob, RegexJobOutput } from '../types'

const TIME_LIMIT_MS = 1000

interface Finished {
  key: string                      // which input this result belongs to
  text: string                     // the text the match positions refer to
  output: RegexJobOutput | null    // null = stopped or failed
}

export function useRegexJob(job: RegexJob) {
  const [finished, setFinished] = useState<Finished | null>(null)
  // A string changes only when the content changes, so the effect does not re-run needlessly
  const key = JSON.stringify(job)

  useEffect(() => {
    const input: RegexJob = JSON.parse(key)
    const worker = new Worker(new URL('../workers/regex.worker.ts', import.meta.url), {
      type: 'module',
    })
    let timer: number | undefined

    const finish = (output: RegexJobOutput | null) => {
      window.clearTimeout(timer)
      worker.terminate()
      setFinished({ key, text: input.text, output })
    }

    worker.onmessage = (event) => {
      if (event.data.type === 'ready') {
        // Start the clock only once the worker has loaded
        timer = window.setTimeout(() => finish(null), TIME_LIMIT_MS)
        worker.postMessage(input)
      } else {
        finish(event.data.output)
      }
    }
    worker.onerror = () => finish(null)

    // Cleanup: runs before the next effect, cancelling out-of-date work
    return () => {
      window.clearTimeout(timer)
      worker.terminate()
    }
  }, [key])

  return { finished, isCurrent: finished?.key === key }
}
