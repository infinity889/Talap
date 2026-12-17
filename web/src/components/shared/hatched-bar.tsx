import { cn } from '../../lib/cn'

interface HatchedBarProps {
  readonly percent: number
  readonly height?: 'sm' | 'md' | 'lg'
  readonly className?: string
  readonly fillClassName?: string
}

export function HatchedBar({
  percent,
  height = 'md',
  className,
  fillClassName
}: HatchedBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const heightClass = height === 'sm' ? 'h-1.5' : height === 'lg' ? 'h-3' : 'h-2'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]',
        heightClass,
        className
      )}
    >
      {clamped > 0 && (
        <div
          className={cn(
            'h-full rounded-full bg-[var(--accent)] transition-[width] duration-200',
            fillClassName
          )}
          style={{ width: `${clamped}%` }}
        />
      )}
    </div>
  )
}
