import { splitQuoteSegments } from '../../lib/quote'
import type { LanguageCode } from '../../types/talap'

interface QuoteHighlightProps {
  readonly fullText: string
  readonly quote: string
  readonly start: number
  readonly end: number
  readonly language?: LanguageCode
  readonly compact?: boolean
}

export function QuoteHighlight({
  fullText,
  quote,
  start,
  end,
  compact = false
}: QuoteHighlightProps) {
  const segments = splitQuoteSegments(fullText, start, end, quote)

  return (
    <blockquote className="m-0 rounded-lg bg-[var(--surface-subtle)]/80 px-4 py-3">
      <p
        className={
          compact
            ? 'text-sm leading-relaxed text-[var(--text-primary)] break-words'
            : 'text-sm leading-relaxed text-[var(--text-primary)] break-words'
        }
      >
        {segments.valid ? (
          <>
            <span>{segments.before}</span>
            <mark className="rounded-xs bg-[var(--mark-bg)] px-1 py-0.5 font-medium text-[var(--mark-text)]">
              {segments.quote}
            </mark>
            <span>{segments.after}</span>
          </>
        ) : (
          <span>{fullText}</span>
        )}
      </p>
    </blockquote>
  )
}
