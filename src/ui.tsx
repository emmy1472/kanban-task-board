import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { SignalHigh, SignalLow, SignalMedium } from 'lucide-react'
import clsx from 'clsx'
import type { Priority } from './kanban'

type Variant = 'ink' | 'line' | 'quiet' | 'danger'

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }>(
  function Button({ variant = 'line', className, ...props }, ref) {
    return (
      <button
        ref={ref}
        className={clsx(
          'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3.5 text-[13px] font-medium transition-colors disabled:cursor-wait disabled:opacity-60',
          variant === 'ink' && 'bg-ink text-sheet hover:bg-ink-2',
          variant === 'line' && 'border border-rule bg-sheet text-ink hover:border-ink-2',
          variant === 'quiet' && 'text-ink-2 hover:bg-rule-2 hover:text-ink',
          variant === 'danger' && 'text-signal hover:bg-signal-soft',
          className,
        )}
        {...props}
      />
    )
  },
)

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-sm border border-rule bg-sheet px-1.5 py-px font-mono text-[10.5px] text-mute">{children}</kbd>
  )
}

const PRIORITY = {
  high: { Icon: SignalHigh, label: 'High', cls: 'text-signal' },
  medium: { Icon: SignalMedium, label: 'Medium', cls: 'text-warn' },
  low: { Icon: SignalLow, label: 'Low', cls: 'text-mute' },
} as const

export function PriorityMark({ value, withLabel = false }: { value: Priority; withLabel?: boolean }) {
  const { Icon, label, cls } = PRIORITY[value]
  return (
    <span className={clsx('inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide', cls)} title={`${label} priority`}>
      <Icon size={15} strokeWidth={2.25} aria-hidden />
      {withLabel ? label : <span className="sr-only">{label} priority</span>}
    </span>
  )
}

export function relativeDate(iso: string) {
  const d = new Date(iso)
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
