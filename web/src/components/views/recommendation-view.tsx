import {
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  MessageSquareQuote,
  Printer
} from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import { buildRecommendationMarkdown } from '../../lib/export-markdown'
import type { TalapSnapshot } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import {
  OriginBadge,
  PublisherRoleBadge,
  VacancyStatusBadge
} from '../shared/origin-badges'
import { QuoteHighlight } from '../shared/quote-highlight'
import { Badge, Button, Card, EmptyState, SectionHeader } from '../ui/primitives'

interface RecommendationViewProps {
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly onSelectConcept: (conceptId: string) => void
}

export function RecommendationView({
  snapshot,
  selectedConceptId,
  onSelectConcept
}: RecommendationViewProps) {
  const { locale, t, pick } = useI18n()
  const [checkedByRec, setCheckedByRec] = useState<Record<string, readonly string[]>>({})
  const [copied, setCopied] = useState(false)

  if (snapshot.recommendations.length === 0) {
    return (
      <div className="space-y-6">
        <SectionHeader title={t.recommendation.title} subtitle={t.recommendation.subtitle} />
        <EmptyState
          icon={<ClipboardCheck className="h-7 w-7" />}
          title={t.recommendation.noRecommendations}
          description={t.recommendation.subtitle}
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
  const revMap = new Map(snapshot.reviews.map((r) => [r.id, r]))

  const checkedList = checkedByRec[activeRec.conceptId] ?? []
  const checkedSet = new Set(checkedList)
  const totalCriteria = activeRec.standTask.criteria.length
  const progressPct = totalCriteria > 0 ? Math.round((checkedSet.size / totalCriteria) * 100) : 0

  const toggleCriterion = (criterionId: string) => {
    setCheckedByRec((prev) => {
      const current = prev[activeRec.conceptId] ?? []
      const next = current.includes(criterionId)
        ? current.filter((id) => id !== criterionId)
        : [...current, criterionId]
      return { ...prev, [activeRec.conceptId]: next }
    })
  }

  const buildMarkdown = () =>
    buildRecommendationMarkdown({
      snapshot,
      recommendation: activeRec,
      demand: activeDemand,
      module: targetModule,
      checkedCriteria: checkedSet,
      locale
    })

  const handleCopy = async () => {
    const md = buildMarkdown()
    try {
      await navigator.clipboard.writeText(md)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard unavailable
    }
  }

  const handleDownload = () => {
    const md = buildMarkdown()
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `talap-${activeRec.conceptId}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.recommendation.title}
        subtitle={t.recommendation.subtitle}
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
            <Button variant="primary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              {t.recommendation.printCard}
            </Button>
          </>
        }
      />

      {/* Skill Selector Tabs */}
      {snapshot.recommendations.length > 1 && (
        <div className="no-print flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] pb-3">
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
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer text-left',
                  isSelected
                    ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                    : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* Module Update Diff Card (unified split, no nested cards) */}
      <Card className="print-card overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono-data font-medium text-[var(--accent)]">
              {targetModule ? `${targetModule.id} · ${targetModule.title}` : activeRec.moduleId}
            </span>
            {targetModule && <OriginBadge origin={targetModule.origin} />}
            {activeDemand && (
              <span className="font-mono-data text-[var(--text-muted)]">
                · {activeDemand.uniqueEmployers.length} employer_id ·{' '}
                {activeDemand.uniqueVacancies.length} vac
              </span>
            )}
          </div>

          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {activeDemand
              ? locale === 'kk'
                ? activeDemand.concept.labelKk
                : activeDemand.concept.canonicalLabel
              : activeRec.conceptId}
          </h2>

          <p className="max-w-[70ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            <strong className="font-medium text-[var(--text-primary)]">
              {t.recommendation.whyPriority}:{' '}
            </strong>
            {pick(activeRec.priorityReason)}
          </p>
        </div>

        {/* Before -> After Clean Split */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 sm:p-6 bg-[var(--surface-subtle)]/40 space-y-2.5">
            <Badge tone="archive">{t.recommendation.beforeLabel}</Badge>
            {activeRec.beforeOutcome ? (
              <>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {activeRec.beforeOutcome.text}
                </p>
                <dl className="space-y-1 text-xs leading-relaxed text-[var(--text-muted)] pt-1">
                  <div>
                    <dt className="inline font-medium text-[var(--text-secondary)]">
                      {t.curriculum.actionLabel}:{' '}
                    </dt>
                    <dd className="inline">{activeRec.beforeOutcome.action}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--text-secondary)]">
                      {t.curriculum.objectLabel}:{' '}
                    </dt>
                    <dd className="inline">{activeRec.beforeOutcome.object}</dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--text-secondary)]">
                      {t.curriculum.criterionLabel}:{' '}
                    </dt>
                    <dd className="inline">{activeRec.beforeOutcome.criterion}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-sm italic text-[var(--text-muted)]">
                {t.recommendation.noBeforeOutcome}
              </p>
            )}
          </div>

          <div className="p-5 sm:p-6 talap-hero-surface space-y-2.5">
            <Badge tone="covered">{t.recommendation.afterLabel}</Badge>
            <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
              {pick(activeRec.proposedOutcome.text)}
            </p>
            <dl className="space-y-1 text-xs leading-relaxed text-[var(--text-secondary)] pt-1">
              <div>
                <dt className="inline font-medium text-[var(--text-primary)]">
                  {t.curriculum.actionLabel}:{' '}
                </dt>
                <dd className="inline">{pick(activeRec.proposedOutcome.action)}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-[var(--text-primary)]">
                  {t.curriculum.objectLabel}:{' '}
                </dt>
                <dd className="inline">{pick(activeRec.proposedOutcome.object)}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-[var(--text-primary)]">
                  {t.curriculum.criterionLabel}:{' '}
                </dt>
                <dd className="inline">{pick(activeRec.proposedOutcome.criterion)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </Card>

      {/* Stand Verification Task Card — Acadence dark midnight navy spotlight header */}
      <Card className="print-card overflow-hidden">
        <div className="p-5 sm:p-6 bg-[var(--surface-dark-card)] text-white space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-white">
              {pick(activeRec.standTask.title)}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-mono-data font-medium text-white shrink-0">
              <Clock className="h-3.5 w-3.5 text-sky-300" />
              {activeRec.standTask.durationMinutes} {t.recommendation.minutesShort}
            </span>
          </div>

          <div className="rounded-2xl bg-white/8 px-4 py-3">
            <h3 className="text-xs font-semibold text-sky-300">
              {t.recommendation.scenarioLabel}
            </h3>
            <p className="mt-1 max-w-[74ch] text-sm leading-relaxed text-slate-100">
              {pick(activeRec.standTask.faultScenario)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          {/* Left: Equipment, Steps, Expected Artifact */}
          <div className="lg:col-span-7 p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                {t.recommendation.equipmentLabel}
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeRec.standTask.equipment.map((eq, i) => (
                  <li key={i}>{pick(eq)}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                {t.recommendation.stepsLabel}
              </h3>
              <ol className="list-decimal pl-5 space-y-2 text-sm leading-relaxed text-[var(--text-primary)]">
                {activeRec.standTask.steps.map((step, i) => (
                  <li key={i}>{pick(step)}</li>
                ))}
              </ol>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                {t.recommendation.artifactLabel}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
                {pick(activeRec.standTask.expectedArtifact)}
              </p>
            </div>
          </div>

          {/* Right: Interactive Evaluation Checklist */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  {t.recommendation.checklistLabel}
                </h3>
                <span className="text-xs font-mono-data tabular-nums text-[var(--text-secondary)]">
                  {t.recommendation.checklistProgress}: {checkedSet.size}/{totalCriteria}
                </span>
              </div>
              <HatchedBar percent={progressPct} height="md" />
            </div>

            <div className="divide-y divide-[var(--border-subtle)] flex-1">
              {activeRec.standTask.criteria.map((crit) => {
                const isChecked = checkedSet.has(crit.id)
                return (
                  <label
                    key={crit.id}
                    className={cn(
                      'flex items-start gap-3 px-5 py-3.5 text-sm transition-colors duration-150 cursor-pointer',
                      isChecked
                        ? 'bg-[var(--status-covered-bg)]/45 text-[var(--text-primary)]'
                        : 'hover:bg-[var(--surface-subtle)]/45 text-[var(--text-secondary)]'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCriterion(crit.id)}
                      className="mt-0.5 h-4 w-4 accent-[var(--accent)] cursor-pointer shrink-0"
                    />
                    <span className="leading-snug">{pick(crit.text)}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Supporting Employer Evidence + Separate Mentor Review (unified split) */}
      {activeDemand && (
        <Card className="print-card overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
            <div className="lg:col-span-7 divide-y divide-[var(--border-subtle)]">
              <div className="px-5 py-3.5 bg-[var(--surface-subtle)]/35">
                <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t.recommendation.evidenceTitle} ({activeDemand.uniqueEmployers.length}{' '}
                  employer_id)
                </h3>
              </div>
              {activeDemand.acceptedVacancyEvidence.map((ev) => {
                const vac = vacMap.get(ev.sourceId)
                return (
                  <div key={ev.evidenceId} className="px-5 py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">
                        <span className="font-mono-data text-[var(--accent)] mr-1.5">
                          {ev.sourceId}
                        </span>
                        {vac ? vac.employer : ev.employer_id}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {ev.status && <VacancyStatusBadge status={ev.status} />}
                        {ev.publisherRole && <PublisherRoleBadge role={ev.publisherRole} />}
                      </div>
                    </div>
                    <QuoteHighlight
                      fullText={vac ? vac.text : ev.quote}
                      quote={ev.quote}
                      start={ev.start}
                      end={ev.end}
                      language={ev.language}
                      compact
                    />
                    {ev.sourceUrl && (
                      <a
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        {t.demand.sourceLink}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>

            {activeDemand.reviewEvidence.length > 0 && (
              <div className="lg:col-span-5 bg-[var(--status-example-bg)]/30 divide-y divide-[var(--border-subtle)]">
                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareQuote className="h-4 w-4 text-[var(--status-example-text)]" />
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.recommendation.mentorTitle}
                    </h3>
                  </div>
                  <OriginBadge origin="example" />
                </div>
                <div className="px-5 py-4 space-y-3">
                  <p className="text-[11px] font-medium text-[var(--status-example-text)]">
                    {t.recommendation.mentorDisclaimer}
                  </p>
                  {activeDemand.reviewEvidence.map((ev) => {
                    const rev = revMap.get(ev.sourceId)
                    return (
                      <div key={ev.evidenceId} className="space-y-1.5">
                        <div className="text-xs font-mono-data font-medium text-[var(--status-example-text)]">
                          {ev.sourceId}
                        </div>
                        <QuoteHighlight
                          fullText={rev ? rev.text : ev.quote}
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
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
