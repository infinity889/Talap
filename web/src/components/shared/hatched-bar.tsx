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
  const heightClass = height === 'sm' ? 'h-2.5' : height === 'lg' ? 'h-5' : 'h-4'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'talap-hatched-track w-full overflow-hidden rounded-[6px]',
        heightClass,
        className
      )}
    >
      {clamped > 0 && (
        <div
          className={cn(
            'h-full rounded-[6px] bg-[var(--accent)] transition-[width] duration-200',
            fillClassName
          )}
          style={{ width: `${clamped}%` }}
        />
      )}
    </div>
  )
}
