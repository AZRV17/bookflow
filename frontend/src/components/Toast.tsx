import { CheckCircle2 } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function Toast() {
  const { toast } = useApp()
  if (!toast) return null

  return (
    <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
      <span>{toast.text}</span>
    </div>
  )
}
