import { CalendarCheck2 } from 'lucide-react'

interface BrandLogoProps {
  size?: 'sm' | 'md'
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const boxClass = size === 'sm' ? 'h-7 w-7 rounded-md' : 'h-8 w-8 rounded-lg'
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5'
  const textClass = size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxClass} inline-flex items-center justify-center bg-emerald-600 text-white shadow-xs`}
      >
        <CalendarCheck2 className={iconClass} strokeWidth={2.2} />
      </span>
      <span className={`${textClass} font-semibold tracking-tight text-zinc-900`}>
        Book<span className="text-emerald-600">Flow</span>
      </span>
    </span>
  )
}
