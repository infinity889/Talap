import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Printer
} from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import { buildRecommendationMarkdown } from '../../lib/export-markdown'
import type { TalapSnapshot } from '../../types/talap'
import { Badge, Button, Card, EmptyState, SectionHeader } from '../ui/primitives'

interface CurriculumEditViewProps {
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly onSelectConcept: (conceptId: string) => void
  readonly onBack?: () => void
}

export function CurriculumEditView({
  snapshot,
  selectedConceptId,
  onSelectConcept,
  onBack
}: CurriculumEditViewProps) {
  const { locale, t, pick } = useI18n()
  const [copied, setCopied] = useState(false)

  if (snapshot.recommendations.length === 0) {
    return (
      <div className="space-y-6">
        <SectionHeader title={t.roles.tabCurriculumEdit} />
        <EmptyState
          icon={<FileCheck2 className="h-7 w-7" />}
          title={t.recommendation.noRecommendations}
          description={t.curriculum.subtitle}
        />
      </div>
    )
  }

  const activeRec =
    snapshot.recommendations.find((r) => r.conceptId === selectedConceptId) ??
    snapshot.recommendations[0]!

  const demandList = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const activeDemand = demandList.find((d) => d.concept.conceptId === activeRec.conceptId)
  const targetModule = snapshot.modules.find((m) => m.id === activeRec.moduleId)
  const vacMap = new Map(snapshot.vacancies.map((v) => [v.id, v]))

  const buildMarkdown = () =>
    buildRecommendationMarkdown({
      snapshot,
      recommendation: activeRec,
      demand: activeDemand,
      module: targetModule,
      checkedCriteria: new Set(),
      locale
    })

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard unavailable
    }
  }

  const handleDownload = () => {
    const blob = new Blob([buildMarkdown()], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `talap-${activeRec.conceptId}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.roles.tabGaps}</span>
        </button>
      )}
      <SectionHeader
        title={t.roles.tabCurriculumEdit}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t.recommendation.copied : t.recommendation.copyMarkdown}
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              {t.recommendation.downloadMarkdown}
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              {t.recommendation.printCard}
            </Button>
          </>
        }
      />

      {/* Skill Selector */}
      {snapshot.recommendations.length > 1 && (
        <div
          className="no-print flex flex-wrap gap-2"
          role="group"
          aria-label={t.recommendation.selectSkillLabel}
        >
          {snapshot.recommendations.map((rec) => {
            const concept = snapshot.concepts.find((c) => c.conceptId === rec.conceptId)
            const label = concept
              ? locale === 'kk'
                ? concept.labelKk
                : concept.canonicalLabel
              : rec.conceptId
            const isSelected = rec.conceptId === activeRec.conceptId
            return (
              <button
                key={rec.conceptId}
                type="button"
                onClick={() => onSelectConcept(rec.conceptId)}
                aria-pressed={isSelected}
                className={cn(
                  'rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer border',
                  isSelected
                    ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] border-transparent'
                    : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* Target Module & Reason */}
      <Card className="p-6 space-y-3 print-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {targetModule ? targetModule.title : activeRec.moduleId}
          </h2>
          {activeDemand && (
            <span className="text-sm text-[var(--text-muted)]">
              {activeDemand.uniqueEmployers.length} {t.roles.companiesWord} ·{' '}
              {activeDemand.uniqueVacancies.length} {t.roles.vacanciesWord}
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          {pick(activeRec.priorityReason)}
        </p>
      </Card>

      {/* Before -> After Outcome Comparison */}
      <Card className="overflow-hidden print-card">
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          {/* Before */}
          <div className="p-6 space-y-3 bg-[var(--surface-canvas)]/50">
            <Badge tone="archive">{t.recommendation.beforeLabel}</Badge>
            {activeRec.beforeOutcome ? (
              <div className="space-y-3">
                <p className="text-base font-medium leading-relaxed text-[var(--text-primary)]">
                  {activeRec.beforeOutcome.text}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">
                  <span className="font-medium text-[var(--text-primary)]">
                    {t.curriculum.criterionLabel}:{' '}
                  </span>
                  {activeRec.beforeOutcome.criterion}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                {t.recommendation.noBeforeOutcome}
              </p>
            )}
          </div>

          {/* Proposed */}
          <div className="p-6 space-y-3 bg-[var(--accent-soft)]/35">
            <Badge tone="accent">{t.recommendation.afterLabel}</Badge>
            <div className="space-y-3">
              <p className="text-base font-semibold leading-relaxed text-[var(--text-primary)]">
                {pick(activeRec.proposedOutcome.text)}
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                <span className="font-medium text-[var(--text-primary)]">
                  {t.curriculum.criterionLabel}:{' '}
                </span>
                {pick(activeRec.proposedOutcome.criterion)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Supporting Employer Quotes */}
      {activeDemand && activeDemand.acceptedVacancyEvidence.length > 0 && (
        <Card className="p-6 space-y-4">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {t.recommendation.evidenceTitle}
          </h3>
          <div className="divide-y divide-[var(--border-subtle)]">
            {activeDemand.acceptedVacancyEvidence.slice(0, 4).map((ev) => {
              const vac = vacMap.get(ev.sourceId)
              return (
                <div key={ev.evidenceId} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[var(--text-primary)]">
                      {vac?.employer ?? ev.sourceId}
                    </span>
                    {ev.sourceUrl && (
                      <a
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-[var(--accent)] hover:underline"
                      >
                        {t.demand.sourceLink}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    «{ev.quote}»
                  </p>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
