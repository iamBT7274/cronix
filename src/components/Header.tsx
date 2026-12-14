import { Check, Link } from 'lucide-react'
import { useState } from 'react'
import type { Mode, Preset, PresetData } from '../types'
import { encodeState, isTextTooLongToShare } from '../utils/urlState'
import { PresetManager } from './PresetManager'
import { chipClass, inputClass } from './ui'

interface Props {
  current: PresetData
  onModeChange: (mode: Mode) => void
  onLoadPreset: (preset: Preset) => void
}

const MODES: { id: Mode; label: string }[] = [
  { id: 'regex', label: 'Regex Tester' },
  { id: 'cron', label: 'Cron Playground' },
]

export function Header({ current, onModeChange, onLoadPreset }: Props) {
  const [copiedLink, setCopiedLink] = useState('')
  const [manualLink, setManualLink] = useState('')

  const link = window.location.origin + window.location.pathname + encodeState(current)
  // "Copied!" disappears by itself once you change anything
  const copied = copiedLink === link

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopiedLink(link)
      setManualLink('')
      window.setTimeout(() => setCopiedLink(''), 2000)
    } catch {
      setManualLink(link)   // clipboard blocked: let the user copy by hand
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="relative mx-auto flex max-w-6xl flex-wrap items-center gap-3 p-4">
        <div className="mr-auto">
          <h1 className="text-xl font-bold">Cronix</h1>
          <p className="text-xs text-slate-500">Regex &amp; Cron Playground</p>
        </div>

        <nav className="flex rounded-lg bg-slate-100 p-1">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              aria-pressed={current.mode === mode.id}
              className={`cursor-pointer rounded-md px-3 py-1 text-sm font-medium ${
                current.mode === mode.id ? 'bg-white shadow-sm' : 'text-slate-500'
              }`}
              onClick={() => onModeChange(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </nav>

        <button type="button" className={`${chipClass} inline-flex items-center gap-1 py-2`} onClick={copy}>
          {copied ? <Check size={14} className="text-emerald-600" /> : <Link size={14} />}
          {copied ? 'Copied!' : 'Copy Share Link'}
        </button>

        <PresetManager current={current} onLoad={onLoadPreset} />

        {manualLink && (
          <label className="w-full text-xs">
            Copying was blocked. Select and copy this link:
            <input readOnly className={inputClass} value={manualLink} onFocus={(e) => e.target.select()} />
          </label>
        )}
        {current.mode === 'regex' && isTextTooLongToShare(current.text) && (
          <p className="w-full text-xs text-amber-800">
            Your test text is too long for a link, so the shared link will not include it.
          </p>
        )}
      </div>
    </header>
  )
}
