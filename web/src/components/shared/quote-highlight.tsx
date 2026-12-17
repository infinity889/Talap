import { splitQuoteSegments } from '../../lib/quote'
import type { LanguageCode } from '../../types/talap'
import { useI18n } from '../../i18n/use-i18n'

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
  language,
  compact = false
}: QuoteHighlightProps) {
  const { t } = useI18n()
  const segments = splitQuoteSegments(fullText, start, end, quote)

  return (
    <blockquote className="m-0 rounded-lg bg-[var(--surface-subtle)]/80 px-3.5 py-2.5">
      <p
        className={
          compact
            ? 'text-[13px] leading-relaxed text-[var(--text-primary)] break-words'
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
      <footer className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)] font-mono-data">
        <span>
          {t.demand.quotePosition} [{start}..{end}]
        </span>
        {language && (
          <span className="uppercase">
            {t.demand.originalLang}: {language}
          </span>
        )}
      </footer>
    </blockquote>
  )
}
