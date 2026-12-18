import { ArrowLeft, Database, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { getEvidenceForSource } from '../../lib/demand'
import type { TalapSnapshot } from '../../types/talap'
import {
  OriginBadge,
  PublisherRoleBadge,
  VacancyStatusBadge
} from '../shared/origin-badges'
import { useSource } from '../shared/source-dialog'
import { Button, Card, EmptyState, Input, SectionHeader } from '../ui/primitives'

interface SourcesViewProps {
  readonly snapshot: TalapSnapshot
  readonly onBackToDemand?: () => void
}

type SourceFilter = 'all' | 'vacancies' | 'reviews'

export function SourcesView({ snapshot, onBackToDemand }: SourcesViewProps) {
  const { locale, t } = useI18n()
  const [filter, setFilter] = useState<SourceFilter>('all')
  const [query, setQuery] = useState('')
  const open = useSource()

  const evidenceWord = locale === 'kk' ? 'дәлелдер' : 'свидетельств'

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

  return (
    <div className="space-y-6">
      {onBackToDemand && (
        <button
          type="button"
          onClick={onBackToDemand}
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
          className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-0.5 self-start"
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
                'rounded px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
                filter === key
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] [box-shadow:var(--shadow-card)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-md">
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

      {/* Editorial Registry List */}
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
            return (
              <div
                key={vac.id}
                className="px-4 py-3.5 sm:px-5 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between hover:bg-[var(--surface-subtle)]/55 transition-colors duration-150"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-mono-data text-xs text-[var(--text-muted)] shrink-0">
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
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs text-[var(--text-muted)]">
                    <VacancyStatusBadge status={vac.status} />
                    <PublisherRoleBadge role={vac.publisherRole} />
                    <span>{vac.location}</span>
                    {vac.publishedOn && (
                      <span className="font-mono-data">· {vac.publishedOn}</span>
                    )}
                    <span className="font-mono-data">
                      · {evidenceWord}: {evs.length}
                    </span>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="self-start shrink-0"
                  onClick={() => open(vac.id)}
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
                className="px-4 py-3.5 sm:px-5 bg-[var(--surface-sky)]/50 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between hover:bg-[var(--surface-sky)]/80 transition-colors duration-150"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-data text-xs text-[var(--text-muted)]">
                      {rev.id}
                    </span>
                    <OriginBadge origin={rev.origin} />
                    <span className="text-xs font-mono-data text-[var(--text-muted)]">
                      · {evidenceWord}: {evs.length}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-primary)] max-w-[74ch]">
                    {rev.text}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="self-start shrink-0"
                  onClick={() => open(rev.id)}
                >
                  {t.sources.openRecord}
                </Button>
              </div>
            )
          })}
        </Card>
      )}
    </div>
  )
}
