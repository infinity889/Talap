import { ArrowLeft, Database, ExternalLink, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { getEvidenceForSource } from '../../lib/demand'
import type { ReviewRecord, TalapSnapshot, VacancyRecord } from '../../types/talap'
import {
  EvidenceKindBadge,
  OriginBadge,
  PublisherRoleBadge,
  VacancyStatusBadge
} from '../shared/origin-badges'
import { QuoteHighlight } from '../shared/quote-highlight'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../ui/dialog'
import { Badge, Button, Card, EmptyState, Input, SectionHeader } from '../ui/primitives'

interface SourcesViewProps {
  readonly snapshot: TalapSnapshot
  readonly onBack?: () => void
}

type SourceFilter = 'all' | 'vacancies' | 'reviews'

type SelectedItem =
  | { readonly type: 'vacancy'; readonly record: VacancyRecord }
  | { readonly type: 'review'; readonly record: ReviewRecord }
  | null

export function SourcesView({ snapshot, onBack }: SourcesViewProps) {
  const { locale, t } = useI18n()
  const [filter, setFilter] = useState<SourceFilter>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<SelectedItem>(null)

  const filteredVacancies = useMemo(() => {
    if (filter === 'reviews') return []
    const q = query.trim().toLowerCase()
    if (!q) return snapshot.vacancies
    return snapshot.vacancies.filter((v) =>
      [v.id, v.employer, v.employer_id, v.title, v.location, v.text, v.status, v.publisherRole]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [snapshot.vacancies, filter, query])

  const filteredReviews = useMemo(() => {
    if (filter === 'vacancies') return []
    const q = query.trim().toLowerCase()
    if (!q) return snapshot.reviews
    return snapshot.reviews.filter((r) =>
      [r.id, r.text, r.origin].join(' ').toLowerCase().includes(q)
    )
  }, [snapshot.reviews, filter, query])

  const totalVisible = filteredVacancies.length + filteredReviews.length

  const selectedEvidence = selected
    ? getEvidenceForSource(snapshot, selected.type, selected.record.id)
    : []

  const conceptMap = new Map(snapshot.concepts.map((c) => [c.conceptId, c]))

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.roles.tabDemand}</span>
        </button>
      )}
      <SectionHeader title={t.sources.title} subtitle={t.sources.subtitle} />

      {/* Clean Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1 [box-shadow:var(--shadow-card)] self-start"
        >
          {(
            [
              ['all', `${t.sources.filterAll} (${snapshot.vacancies.length + snapshot.reviews.length})`],
              ['vacancies', `${t.sources.filterVacancies} (${snapshot.vacancies.length})`],
              ['reviews', `${t.sources.filterReviews} (${snapshot.reviews.length})`]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
                filter === key
                  ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.sources.searchPlaceholder}
            aria-label={t.sources.searchPlaceholder}
            className="pl-9"
          />
        </div>
      </div>

      {/* Dense, Scannable Registry List (no 23-card grid slop) */}
      {totalVisible === 0 ? (
        <EmptyState
          icon={<Database className="h-7 w-7" />}
          title={t.sources.emptyTitle}
          description={t.sources.emptyDesc}
        />
      ) : (
        <Card className="overflow-hidden divide-y divide-[var(--border-subtle)]">
          {filteredVacancies.map((vac) => {
            const evs = getEvidenceForSource(snapshot, 'vacancy', vac.id)
            const shortNum = vac.id.replace('vac-', 'V')
            return (
              <div
                key={vac.id}
                className="px-4 py-3.5 sm:px-5 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between hover:bg-[var(--surface-subtle)]/40 transition-colors duration-150"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold font-mono-data mt-0.5',
                      vac.status === 'active'
                        ? 'bg-[#e7f7ee] text-[#136c3b] dark:bg-[#123322] dark:text-[#4ade80]'
                        : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    )}
                  >
                    {shortNum}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono-data text-xs font-medium text-[var(--accent)]">
                        {vac.id}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {vac.employer}
                      </span>
                      <span className="text-xs text-[var(--text-secondary)] truncate">
                        — {vac.title}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-muted)] line-clamp-1 max-w-[74ch]">
                      {vac.text}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[var(--text-muted)]">
                      <VacancyStatusBadge status={vac.status} />
                      <PublisherRoleBadge role={vac.publisherRole} />
                      <span className="font-mono-data">{vac.location}</span>
                      {vac.publishedOn && (
                        <span className="font-mono-data">· {vac.publishedOn}</span>
                      )}
                      <span className="font-mono-data">· evidence: {evs.length}</span>
                    </div>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="self-start shrink-0"
                  onClick={() => setSelected({ type: 'vacancy', record: vac })}
                >
                  {t.sources.openRecord}
                </Button>
              </div>
            )
          })}

          {filteredReviews.map((rev) => {
            const evs = getEvidenceForSource(snapshot, 'review', rev.id)
            return (
              <div
                key={rev.id}
                className="px-4 py-3.5 sm:px-5 bg-[var(--status-example-bg)]/20 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between hover:bg-[var(--status-example-bg)]/35 transition-colors duration-150"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-data text-xs font-medium text-[var(--status-example-text)]">
                      {rev.id}
                    </span>
                    <OriginBadge origin={rev.origin} />
                    <span className="text-[11px] font-mono-data text-[var(--text-muted)]">
                      · evidence: {evs.length}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-primary)] max-w-[76ch]">
                    {rev.text}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="self-start shrink-0"
                  onClick={() => setSelected({ type: 'review', record: rev })}
                >
                  {t.sources.openRecord}
                </Button>
              </div>
            )
          })}
        </Card>
      )}

      {/* Record Audit Modal (Radix Dialog, no nested cards) */}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent closeLabel={t.sources.closeDialog}>
          {selected && (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <Badge tone="neutral" className="font-mono-data">
                    {selected.record.id}
                  </Badge>
                  <OriginBadge origin={selected.record.origin} />
                  {selected.type === 'vacancy' && (
                    <>
                      <VacancyStatusBadge status={selected.record.status} />
                      <PublisherRoleBadge role={selected.record.publisherRole} />
                    </>
                  )}
                </div>
                <DialogTitle>
                  {selected.type === 'vacancy'
                    ? `${selected.record.employer} — ${selected.record.title}`
                    : `${t.sources.dialogTitle} · ${selected.record.id}`}
                </DialogTitle>
                {selected.type === 'vacancy' && (
                  <DialogDescription>
                    {t.sources.locationLabel}: {selected.record.location} ·{' '}
                    {t.sources.publishedLabel}: {selected.record.publishedOn ?? t.sources.noDate} ·{' '}
                    {t.sources.capturedLabel}: {selected.record.capturedOn}
                  </DialogDescription>
                )}
              </DialogHeader>

              {selected.type === 'vacancy' && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    <strong className="font-medium text-[var(--text-primary)]">
                      {t.sources.relevanceLabel}:
                    </strong>{' '}
                    {selected.record.relevance}
                  </span>
                  {selected.record.sourceUrl && (
                    <a
                      href={selected.record.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                    >
                      {t.demand.sourceLink}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  {t.sources.fullTextLabel}
                </h3>
                <p className="rounded-lg bg-[var(--surface-subtle)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
                  {selected.record.text}
                </p>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2.5">
                  {t.sources.extractedLabel} ({selectedEvidence.length})
                </h3>
                {selectedEvidence.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)]">{t.sources.noExtracted}</p>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {selectedEvidence.map((ev) => {
                      const concept = conceptMap.get(ev.conceptId)
                      const skillLabel = concept
                        ? locale === 'kk'
                          ? concept.labelKk
                          : concept.canonicalLabel
                        : ev.canonicalLabel
                      return (
                        <div key={ev.evidenceId} className="py-3 first:pt-0 last:pb-0 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[var(--text-primary)]">
                              {skillLabel}
                            </span>
                            <div className="flex flex-wrap gap-1">
                              <EvidenceKindBadge kind={ev.kind} />
                              <Badge tone="neutral">{t.statuses[ev.decision]}</Badge>
                            </div>
                          </div>
                          <QuoteHighlight
                            fullText={selected.record.text}
                            quote={ev.quote}
                            start={ev.start}
                            end={ev.end}
                            language={ev.language}
                            compact
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
