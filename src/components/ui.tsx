import type { ReactNode } from 'react'

export function Card({ title, aside, children }: {
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export const inputClass =
  'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-slate-900'

export const chipClass =
  'cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium hover:border-slate-400 hover:bg-slate-100'
