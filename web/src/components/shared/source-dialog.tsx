import { ExternalLink } from 'lucide-react'
import {createContext,useContext,useState,useRef,type ReactNode} from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { getEvidenceForSource } from '../../lib/demand'
import { safeUrl } from '../../lib/validate-snapshot'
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
import {Badge,Button} from '../ui/primitives'
import type {SkillEvidenceRecord} from '../../types/talap'
type SelectedItem =
  | { readonly type: 'vacancy'; readonly record: VacancyRecord }
  | { readonly type: 'review'; readonly record: ReviewRecord }
  | null
const SourceContext=createContext<(id:string, evidenceId?:string)=>void>(()=>{})
export const useSource=()=>useContext(SourceContext)

function formatIsoDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  return m ? `${m[3]}.${m[2]}.${m[1]}` : value
}

export function SourceButton({fact}:{fact:SkillEvidenceRecord}){
  const open=useSource()
  const {t}=useI18n()
  return <button type="button" className="text-xs text-[var(--accent)] font-semibold hover:underline cursor-pointer" onClick={()=>open(fact.sourceId,fact.evidenceId)}>{t.integration.source} · {fact.sourceId}</button>
}
export function SourceProvider({snapshot,children}:{snapshot:TalapSnapshot;children:ReactNode}){
  const {t,locale}=useI18n()
  const [selected,setSelected]=useState<SelectedItem>(null)
  const [highlight,mark]=useState<string>()
  const opener=useRef<HTMLElement|null>(null)
  function open(id:string,evidenceId?:string){
    if(!selected) opener.current=document.activeElement as HTMLElement
    mark(evidenceId)
    const vac=snapshot.vacancies.find(v=>v.id===id)
    const rev=snapshot.reviews.find(v=>v.id===id)
    setSelected(vac?{type:'vacancy',record:vac}:rev?{type:'review',record:rev}:null)
  }
  const selectedEvidence = selected
    ? getEvidenceForSource(snapshot, selected.type, selected.record.id)
    : []

  const conceptMap = new Map(snapshot.concepts.map((c) => [c.conceptId, c]))
  const focus=selectedEvidence.find(e=>e.evidenceId===highlight)
  return <SourceContext.Provider value={open}>
    {children}
      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent closeLabel={t.sources.closeDialog} restoreFocus={()=>opener.current?.focus({preventScroll:true})}>
          {selected && (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <Badge tone="neutral" className="font-mono-data">
                    {selected.record.id}
                  </Badge>
                  {selected.record.origin === 'example' && (
                    <OriginBadge origin={selected.record.origin} />
                  )}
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
                    {selected.record.location} ·{' '}
                    {t.sources.publishedLabel}:{' '}
                    {selected.record.publishedOn
                      ? formatIsoDate(selected.record.publishedOn)
                      : t.sources.noDate}
                  </DialogDescription>
                )}
                {selected.type==='review' && <DialogDescription>{t.demand.detailReviewNotice}</DialogDescription>}
              </DialogHeader>
              {selected.type==='vacancy' && selected.record.primaryId!==selected.record.id &&
                <Button onClick={()=>open(selected.record.primaryId)}>{t.integration.original} · {selected.record.primaryId}</Button>}

              {selected.type === 'vacancy' && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    <strong className="font-medium text-[var(--text-primary)]">
                      {t.sources.relevanceLabel}:
                    </strong>{' '}
                    {selected.record.relevance}
                  </span>
                  {safeUrl(selected.record.sourceUrl) && (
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
                  {focus?<><span>{selected.record.text.slice(0,focus.start)}</span><mark>{focus.quote}</mark>{selected.record.text.slice(focus.end)}</>:selected.record.text}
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
                    {selectedEvidence.filter(ev=>!focus||ev.evidenceId===highlight).map((ev) => {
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
                          {ev.reason && (
                            <p className="text-xs text-[var(--text-secondary)]">{ev.reason}</p>
                          )}
                          {!focus && <QuoteHighlight
                            fullText={selected.record.text}
                            quote={ev.quote}
                            start={ev.start}
                            end={ev.end}
                            language={ev.language}
                            compact
                          />}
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
  </SourceContext.Provider>
}
