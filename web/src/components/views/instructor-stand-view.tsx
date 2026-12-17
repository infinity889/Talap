import {
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Printer,
  Wrench
} from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import { buildRecommendationMarkdown } from '../../lib/export-markdown'
import type { TalapSnapshot } from '../../types/talap'
import { Button, Card, EmptyState } from '../ui/primitives'

interface InstructorStandViewProps {
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly onSelectConcept: (conceptId: string) => void
}

export function InstructorStandView({
  snapshot,
  selectedConceptId,
  onSelectConcept
}: InstructorStandViewProps) {
  const { locale, t, pick } = useI18n()
  const [checkedByRec, setCheckedByRec] = useState<Record<string, readonly string[]>>({})
  const [copied, setCopied] = useState(false)

  if (snapshot.recommendations.length === 0) {
    return (
      <EmptyState
        icon={<Wrench className="h-7 w-7" />}
        title={t.recommendation.noRecommendations}
        description={t.roles.instructorHint}
      />
    )
  }

  const activeRec =
    snapshot.recommendations.find((r) => r.conceptId === selectedConceptId) ??
    snapshot.recommendations[0]!

  const demandList = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const activeDemand = demandList.find((d) => d.concept.conceptId === activeRec.conceptId)
  const targetModule = snapshot.modules.find((m) => m.id === activeRec.moduleId)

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
    link.download = `talap-stand-${activeRec.conceptId}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Task Selector + Equipment + Print/Export */}
      <Card className="lg:col-span-4 p-6 space-y-6 no-print">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">
            {t.roles.tabStandTasks}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <Clock className="h-3.5 w-3.5" />
            {activeRec.standTask.durationMinutes} {t.recommendation.minutesShort}
          </span>
        </div>

        {/* Task List */}
        {snapshot.recommendations.length > 1 && (
          <div className="space-y-2" role="group" aria-label={t.roles.selectTask}>
            {snapshot.recommendations.map((rec) => {
              const isSelected = rec.conceptId === activeRec.conceptId
              return (
                <button
                  key={rec.conceptId}
                  type="button"
                  onClick={() => onSelectConcept(rec.conceptId)}
                  aria-pressed={isSelected}
                  className={cn(
                    'w-full rounded-2xl p-3.5 text-left text-sm font-medium transition-all cursor-pointer border',
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  )}
                >
                  {pick(rec.standTask.title)}
                </button>
              )
            })}
          </div>
        )}

        {/* Equipment */}
        <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {t.recommendation.equipmentLabel}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {activeRec.standTask.equipment.map((eq, idx) => (
              <span
                key={idx}
                className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]"
              >
                {pick(eq)}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <Button variant="ink" size="md" className="w-full" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {t.recommendation.printCard}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t.recommendation.copied : 'Markdown'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              {t.recommendation.downloadMarkdown}
            </Button>
          </div>
        </div>
      </Card>

      {/* RIGHT COLUMN: Teal Task Banner + Steps & Checklist */}
      <div className="lg:col-span-8 space-y-6">
        {/* Teal Banner with 2 White Cards inside (EasyLearn style) */}
        <section className="rounded-[28px] bg-[var(--accent)] p-6 text-white [box-shadow:var(--shadow-card)] space-y-5 print-card">
          <div className="space-y-1">
            {targetModule && (
              <div className="text-xs font-medium text-white/80">{targetModule.title}</div>
            )}
            <h2 className="text-xl font-semibold tracking-[-0.015em]">
              {pick(activeRec.standTask.title)}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-[20px] bg-[var(--surface-card)] p-5 text-[var(--text-primary)] space-y-2">
              <h3 className="text-sm font-semibold text-[var(--accent)]">
                {t.recommendation.scenarioLabel}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {pick(activeRec.standTask.faultScenario)}
              </p>
            </div>

            <div className="rounded-[20px] bg-[var(--surface-card)] p-5 text-[var(--text-primary)] space-y-2">
              <h3 className="text-sm font-semibold text-[var(--accent)]">
                {t.recommendation.artifactLabel}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {pick(activeRec.standTask.expectedArtifact)}
              </p>
            </div>
          </div>
        </section>

        {/* Bottom Row: Steps + Interactive Checklist */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Steps */}
          <Card className="md:col-span-6 p-6 space-y-4 print-card">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {t.recommendation.stepsLabel}
            </h3>
            <ol className="space-y-3">
              {activeRec.standTask.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[var(--text-primary)]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold font-mono-data text-[var(--accent)]">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed pt-0.5">{pick(step)}</span>
                </li>
              ))}
            </ol>
          </Card>

          {/* Checklist */}
          <Card className="md:col-span-6 p-6 space-y-4 print-card">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-[var(--accent)]" />
                {t.recommendation.checklistLabel}
              </h3>
              <span className="text-sm font-mono-data font-semibold text-[var(--accent)]">
                {checkedSet.size}/{totalCriteria}
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="space-y-2.5">
              {activeRec.standTask.criteria.map((crit) => {
                const checked = checkedSet.has(crit.id)
                return (
                  <label
                    key={crit.id}
                    className={cn(
                      'flex items-start gap-3 rounded-2xl border p-3.5 text-sm transition-colors cursor-pointer select-none',
                      checked
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCriterion(crit.id)}
                      className="mt-0.5 h-4 w-4 rounded accent-[var(--accent)] cursor-pointer shrink-0"
                    />
                    <span className={cn('leading-relaxed', checked && 'text-[var(--text-primary)] font-medium')}>
                      {pick(crit.text)}
                    </span>
                  </label>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
