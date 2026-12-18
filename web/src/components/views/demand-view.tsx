import { ChevronRight, Database, FilterX, Info, Search } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import type {
  CoverageStatus,
  DemandFilters,
  PublisherRole,
  TalapSnapshot,
  VacancyStatus
} from '../../types/talap'
import { CoverageBadge } from '../shared/origin-badges'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '../ui/dialog'
import {
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader
} from '../ui/primitives'
import { SkillDetailPanel } from './skill-detail-panel'

interface DemandViewProps {
  readonly explicitSelection?: boolean
  readonly filterState?: [DemandFilters,React.Dispatch<React.SetStateAction<DemandFilters>>]
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly onSelectConcept: (conceptId: string) => void
  readonly onOpenRecommendation?: (conceptId: string) => void
  readonly onOpenSources?: () => void
  readonly sourcesCount?: number
}

const ALL_STATUSES: readonly VacancyStatus[] = ['active', 'archived', 'suspended']
const ALL_ROLES: readonly PublisherRole[] = ['direct', 'agency', 'unknown']
const ALL_COVERAGES: readonly CoverageStatus[] = ['gap', 'partial', 'covered', 'review', 'unassessed']

function toggleInList<T>(list: readonly T[], value: T): readonly T[] {
  if (list.includes(value)) {
    return list.length > 1 ? list.filter((item) => item !== value) : list
  }
  return [...list, value]
}

export function DemandView({
  snapshot,
  selectedConceptId,
  explicitSelection,
  filterState,
  onSelectConcept,
  onOpenRecommendation,
  onOpenSources,
  sourcesCount
}: DemandViewProps) {
  const { locale, t, pick } = useI18n()
  const local=useState<DemandFilters>(DEFAULT_DEMAND_FILTERS)
  const [filters, updateFilters] = filterState ?? local
  const [requested, setRequested] = useState(explicitSelection)
  const initialConceptId = explicitSelection ? selectedConceptId : null
  const [openConceptId, setOpenConceptId] = useState<string | null>(initialConceptId)
  const [lastInspectedId, setLastInspectedId] = useState<string | null>(initialConceptId)
  const returnConceptRef = useRef<string | null>(initialConceptId)

  function setFilters(next: React.SetStateAction<DemandFilters>) {
    // An explicit jump must never show a different skill. A new search starts a new selection.
    setRequested(false)
    updateFilters(next)
  }

  function handleOpenSkill(conceptId: string) {
    setRequested(false)
    returnConceptRef.current = conceptId
    setLastInspectedId(conceptId)
    setOpenConceptId(conceptId)
    onSelectConcept(conceptId)
  }

  const rows = useMemo(
    () => computeSkillDemandList(snapshot, filters, locale),
    [snapshot, filters, locale]
  )

  const maxEmployers = useMemo(
    () => Math.max(1, ...rows.map((r) => r.directCount)),
    [rows]
  )

  const activeRow = openConceptId
    ? rows.find((r) => r.concept.conceptId === openConceptId) ?? null
    : null

  const statusNarrowed = filters.statuses.length < ALL_STATUSES.length
  const roleNarrowed = filters.roles.length < ALL_ROLES.length
  const coverageNarrowed = filters.coverage.length < ALL_COVERAGES.length

  const hasCustomFilters =
    filters.query.trim().length > 0 ||
    filters.kind !== 'action' ||
    statusNarrowed ||
    roleNarrowed ||
    coverageNarrowed

  const resetFilters = () => setFilters(DEFAULT_DEMAND_FILTERS)

  const chipClass = (active: boolean, groupNarrowed: boolean) =>
    cn(
      'rounded px-2 py-0.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
      active && groupNarrowed
        ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
        : active
          ? 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
          : 'text-[var(--text-muted)] line-through decoration-[var(--border-strong)] hover:text-[var(--text-secondary)]'
    )

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.demand.title}
        subtitle={t.demand.subtitle}
        actions={
          onOpenSources ? (
            <Button variant="outline" size="sm" onClick={onOpenSources}>
              <Database className="h-3.5 w-3.5" />
              <span>
                {t.roles.tabSources}
                {sourcesCount !== undefined ? ` (${sourcesCount})` : ''}
              </span>
            </Button>
          ) : undefined
        }
      />

      {/* Restrained Toolbar (no loud neon chip soup) */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          {/* Segmented Mode Control */}
          <div
            role="group"
            aria-label={t.demand.modeActions}
            className="inline-flex rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-0.5 self-start"
          >
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, kind: 'action' }))}
              aria-pressed={filters.kind === 'action'}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
                filters.kind === 'action'
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] [box-shadow:var(--shadow-card)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {t.demand.modeActions}
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, kind: 'mention' }))}
              aria-pressed={filters.kind === 'mention'}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer',
                filters.kind === 'mention'
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] [box-shadow:var(--shadow-card)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {t.demand.modeMentions}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 md:justify-end">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                value={filters.query}
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                placeholder={t.demand.searchPlaceholder}
                aria-label={t.demand.searchPlaceholder}
                className="pl-9"
              />
            </div>

            {hasCustomFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <FilterX className="h-3.5 w-3.5" />
                {t.demand.resetFilters}
              </Button>
            )}
          </div>
        </div>

        {/* Filter Groups — quiet neutral by default, accent only when actively narrowed */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[var(--text-muted)] mr-1">{t.demand.filterStatus}:</span>
            {ALL_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={filters.statuses.includes(status)}
                onClick={() =>
                  setFilters((f) => ({ ...f, statuses: toggleInList(f.statuses, status) }))
                }
                className={chipClass(filters.statuses.includes(status), statusNarrowed)}
              >
                {t.statuses[status]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[var(--text-muted)] mr-1">{t.demand.filterRole}:</span>
            {ALL_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={filters.roles.includes(role)}
                onClick={() =>
                  setFilters((f) => ({ ...f, roles: toggleInList(f.roles, role) }))
                }
                className={chipClass(filters.roles.includes(role), roleNarrowed)}
              >
                {t.statuses[role]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[var(--text-muted)] mr-1">{t.demand.filterCoverage}:</span>
            {ALL_COVERAGES.map((cov) => (
              <button
                key={cov}
                type="button"
                aria-pressed={filters.coverage.includes(cov)}
                onClick={() =>
                  setFilters((f) => ({ ...f, coverage: toggleInList(f.coverage, cov) }))
                }
                className={chipClass(filters.coverage.includes(cov), coverageNarrowed)}
              >
                {t.statuses[cov]}
              </button>
            ))}
          </div>
        </div>

        {filters.kind === 'mention' && (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--text-muted)]" />
            <span>{t.demand.mentionsBanner}</span>
          </div>
        )}
      </div>

      {/* Results Table */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<FilterX className="h-7 w-7" />}
          title={t.demand.emptyTitle}
          description={t.demand.emptyDesc}
          action={
            <Button variant="outline" onClick={resetFilters}>
              {t.demand.resetFilters}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="demand-table-caption"
            className="talap-table-region"
          >
            <table className="talap-responsive-table text-left text-sm">
              <caption id="demand-table-caption" className="sr-only">
                {t.demand.tableCaption}
              </caption>
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                  <th scope="col" className="px-4 py-2.5">
                    {t.demand.colSkill}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    {t.demand.colEmployers}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    {t.demand.colVacancies}
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    {t.demand.colBreakdown}
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    {t.demand.colCoverage}
                  </th>
                  <th scope="col" className="px-3 py-2.5 w-8">
                    <span className="sr-only">{t.demand.colAction}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {rows.map((row) => {
                  const isSelected = lastInspectedId === row.concept.conceptId
                  const skillLabel =
                    locale === 'kk' ? row.concept.labelKk : row.concept.canonicalLabel
                  const barPct = Math.round((row.directCount / maxEmployers) * 100)

                  return (
                    <tr
                      key={row.concept.conceptId}
                      onClick={() => handleOpenSkill(row.concept.conceptId)}
                      aria-selected={isSelected}
                      className={cn(
                        'group transition-colors duration-150 cursor-pointer',
                        isSelected
                          ? 'bg-[var(--accent-soft)]/60'
                          : 'hover:bg-[var(--surface-subtle)]/55'
                      )}
                    >
                        <th scope="row" className="px-4 py-3 font-normal">
                          <button id={`demand-${row.concept.conceptId}`} className="text-left font-medium text-[var(--text-primary)] cursor-pointer" type="button">
                            {row.rank ? '№'+row.rank+' · ' : '— '}{skillLabel}
                          </button>
                          {(() => {
                            const cat = pick(row.concept.category)
                            const showCat = cat && cat !== row.concept.conceptId && !cat.includes('/')
                            if (!showCat && row.reviewEvidence.length === 0) return null
                            return (
                              <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                                {showCat ? cat : null}
                                {row.reviewEvidence.length > 0 && (
                                  <span className={cn(showCat && 'ml-2', 'text-[var(--status-example-text)]')}>
                                    {showCat ? '· ' : ''}+{row.reviewEvidence.length} {t.overview.kpiReviews}
                                  </span>
                                )}
                              </div>
                            )
                          })()}
                        </th>
                        <td
                          data-label={t.demand.colEmployers}
                          className="px-4 py-3 text-right"
                        >
                          <div className="inline-flex items-center justify-end gap-2.5">
                            {maxEmployers > 1 && (
                              <span
                                aria-hidden="true"
                                className="hidden sm:inline-block bg-[var(--surface-subtle)] h-1.5 w-20 rounded-sm overflow-hidden"
                              >
                                <span
                                  className="block h-full rounded-sm bg-[var(--accent)]"
                                  style={{ width: `${barPct}%` }}
                                />
                              </span>
                            )}
                            <span className="font-mono-data tabular-nums font-semibold text-[var(--text-primary)] w-4 text-right">
                              {row.directCount}
                            </span>
                          </div>
                        </td>
                        <td
                          data-label={t.demand.colVacancies}
                          className="px-4 py-3 text-right font-mono-data tabular-nums text-[var(--text-secondary)]"
                        >
                          {row.uniqueVacancies.length}
                        </td>
                        <td data-label={t.demand.colBreakdown} className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-data">
                            {row.activeCount > 0 && (
                              <span className="text-[var(--status-covered-text)]">
                                {t.statuses.active}: {row.activeCount}
                              </span>
                            )}
                            {row.archivedCount > 0 && (
                              <span className="text-[var(--text-muted)]">
                                {t.statuses.archived}: {row.archivedCount}
                              </span>
                            )}
                            {row.suspendedCount > 0 && (
                              <span className="text-[var(--status-partial-text)]">
                                {t.statuses.suspended}: {row.suspendedCount}
                              </span>
                            )}
                            {row.agencyCount > 0 && (
                              <span className="text-[var(--status-agency-text)]">
                                {t.statuses.agency}: {row.agencyCount}
                              </span>
                            )}
                          </div>
                        </td>
                        <td data-label={t.demand.colCoverage} className="px-4 py-3">
                          <CoverageBadge status={row.coverageStatus} />
                        </td>
                        <td data-label={t.demand.colAction} className="px-3 py-3 text-right">
                          <ChevronRight
                            className={cn(
                              'h-4 w-4 inline-block transition-transform duration-150',
                              isSelected
                                ? 'text-[var(--accent)] translate-x-0.5'
                                : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                            )}
                          />
                        </td>
                      </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog open={openConceptId !== null} onOpenChange={(open) => !open && setOpenConceptId(null)}>
        <DialogContent
          closeLabel={t.sources.closeDialog}
          className="w-[min(94vw,56rem)] p-0"
          restoreFocus={() => {
            const targetId = returnConceptRef.current
            if (!targetId) return
            document.getElementById(`demand-${targetId}`)?.focus({ preventScroll: true })
          }}
        >
          {activeRow ? (
            <SkillDetailPanel
              snapshot={snapshot}
              demand={activeRow}
              onOpenRecommendation={onOpenRecommendation}
              inDialog
            />
          ) : (
            <div className="p-6">
              <DialogTitle className="sr-only">
                {requested ? t.demand.detailNoQuotes : t.demand.emptyTitle}
              </DialogTitle>
              <DialogDescription className="sr-only">{t.demand.emptyDesc}</DialogDescription>
              <EmptyState
                icon={<FilterX className="h-7 w-7" />}
                title={requested ? t.demand.detailNoQuotes : t.demand.emptyTitle}
                description={t.demand.emptyDesc}
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      resetFilters()
                      setOpenConceptId(null)
                    }}
                  >
                    {t.demand.resetFilters}
                  </Button>
                }
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
