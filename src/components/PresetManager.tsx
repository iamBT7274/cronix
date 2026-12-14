import { Bookmark, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Preset, PresetData } from '../types'
import { loadPresets, savePresets } from '../utils/presetStorage'
import { chipClass, inputClass } from './ui'

export function PresetManager({ current, onLoad }: {
  current: PresetData
  onLoad: (preset: Preset) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [presets, setPresets] = useState(() => loadPresets())
  const [error, setError] = useState('')

  function persist(next: Preset[]) {
    if (savePresets(next)) {
      setPresets(next)
      setError('')
    } else {
      setError('Your browser blocked saving. Check storage settings or private mode.')
    }
  }

  function save(event: FormEvent) {
    event.preventDefault()   // stop the browser reloading the page
    if (!name.trim()) return
    persist([...presets, { ...current, id: crypto.randomUUID(), name: name.trim() }])
    setName('')
  }

  return (
    <div className="sm:relative" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        className={`${chipClass} inline-flex items-center gap-1 py-2`}
        onClick={() => setOpen(!open)}
      >
        <Bookmark size={14} /> Presets ({presets.length})
      </button>

      {open && (
        <div className="absolute inset-x-4 z-10 mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg sm:left-auto sm:right-0 sm:w-80">
          <form onSubmit={save} className="flex gap-2">
            <input
              aria-label="Preset name"
              placeholder={`Name this ${current.mode} preset`}
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit" disabled={!name.trim()} className={`${chipClass} disabled:cursor-not-allowed disabled:opacity-40`}>
              Save
            </button>
          </form>
          {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}

          <ul className="mt-3 max-h-64 space-y-1 overflow-auto">
            {presets.length === 0 && <li className="text-sm text-slate-500">No saved presets yet.</li>}
            {presets.map((preset) => (
              <li key={preset.id} className="flex items-center gap-2">
                <button
                  type="button"
                  className="min-w-0 flex-1 cursor-pointer rounded-md p-2 text-left hover:bg-slate-100"
                  onClick={() => {
                    onLoad(preset)
                    setOpen(false)
                  }}
                >
                  <span className="block truncate text-sm font-medium">{preset.name}</span>
                  <span className="block truncate font-mono text-xs text-slate-500">
                    {preset.mode}: {preset.expr}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete preset ${preset.name}`}
                  className={chipClass}
                  onClick={() => persist(presets.filter((p) => p.id !== preset.id))}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
