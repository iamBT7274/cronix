import { useState } from 'react'
import { CronPlayground } from './components/CronPlayground'
import { Header } from './components/Header'
import { RegexTester } from './components/RegexTester'
import { REGEX_EXAMPLES } from './data/presets'
import type { Mode, Preset, PresetData, TestCase } from './types'
import { decodeState, DEFAULT_CRON, DEFAULT_STATE } from './utils/urlState'

interface RegexState {
  expr: string
  flags: string
  text: string
  cases: TestCase[]
}

function App() {
  // Read the shared link once, on first render
  const [initial] = useState(() => decodeState(window.location.search))
  const [mode, setMode] = useState<Mode>(initial.mode)

  // Each mode keeps its own state, so switching tabs loses nothing
  const [regex, setRegex] = useState<RegexState>(() => {
    const source = initial.mode === 'regex' ? initial : DEFAULT_STATE
    const isDefault = source.expr === DEFAULT_STATE.expr
    return {
      expr: source.expr,
      flags: source.flags,
      text: source.text,
      cases: isDefault ? REGEX_EXAMPLES[0].cases : [],
    }
  })
  const [cron, setCron] = useState(initial.mode === 'cron' ? initial.expr : DEFAULT_CRON)

  const current: PresetData =
    mode === 'regex'
      ? { mode, ...regex }
      : { mode, expr: cron, flags: '', text: '', cases: [] }

  function loadPreset(preset: Preset) {
    setMode(preset.mode)
    if (preset.mode === 'cron') setCron(preset.expr)
    else setRegex({ expr: preset.expr, flags: preset.flags, text: preset.text, cases: preset.cases })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header current={current} onModeChange={setMode} onLoadPreset={loadPreset} />
      <main className="mx-auto max-w-6xl p-4">
        {mode === 'regex' ? (
          <RegexTester {...regex} onChange={(patch) => setRegex((old) => ({ ...old, ...patch }))} />
        ) : (
          <CronPlayground expr={cron} onChange={setCron} />
        )}
      </main>
    </div>
  )
}

export default App
