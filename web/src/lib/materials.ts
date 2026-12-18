import type {Pack,Mode,Student,Proposal,Selection} from '../types/analysis'
import type {TranslationDictionary} from '../i18n/ru'
import {safeUrl} from './validate-snapshot'

export function resolve(pack:Pack,mode:Mode,id:string|null) {
  const r=pack.recommendation
  const proposal=mode==='automatic'?r.card:mode==='manual'?r.manual?.card:r.defense.card
  return proposal && proposal.conceptId===id?proposal:null
}

export function skippedReason(item: Selection, t: TranslationDictionary) {
  const messages: Readonly<Record<string, string>> = t.holdReasons
  const reasons = item.holds.length ? item.holds : item.reasons
  const explanation = reasons.map(reason => Object.hasOwn(messages, reason) ? messages[reason] : reason)
  return `${t.integration.skip} №${item.rank} · ${item.label} — ${explanation.join(', ') || t.integration.unavailableReason}`
}

export function moduleOptions(pack: Pack, moduleId: string) {
  const { selection, manual, defense } = pack.recommendation
  const options: { mode: Mode; card: Proposal }[] = []
  function include(mode: Mode, id: string | null) {
    const card = resolve(pack, mode, id)
    if (card?.status === 'ready' && card.place.moduleId === moduleId) {
      options.push({ mode, card })
    }
  }
  include('automatic', selection.conceptId)
  const decision = manual?.decision
  if (manual?.status === 'ready' && decision?.moduleId === moduleId &&
      decision.basisKey === pack.recommendation.meta.basisKey && !manual.conflicts?.length) {
    include('manual', decision.conceptId)
  }
  include('defense', defense.conceptId)
  return options
}

export function defenseLabel(pack:Pack,t:TranslationDictionary) {
  const s=pack.recommendation.defense.status
  return s==='active'?t.integration.current:s==='historical'?t.integration.period:t.integration[s]
}

const plain=(str:string)=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/[\r\n]+/g,' ').replace(/[\\*_[\]`]/g,'\\$&')

// A student handout is constructed only from the public fields, even for imported files.
export function handout(task:Student,checked:number[],t:TranslationDictionary) {
  const m=t.recommendation
  return ['# '+t.integration.student,plain(task.goal),'## '+m.equipmentLabel,
    ...task.equipment.map(e=>'- '+plain(e)),plain(task.initial),'## '+m.stepsLabel,
    ...task.steps.map((step,i)=>'- ['+(checked.includes(i)?'x':' ')+'] '+plain(step)),
    '## '+m.artifactLabel,plain(task.deliverable),'## '+t.integration.rubric,plain(task.criterion),plain(task.pass)].join('\n\n')
}

export interface ReportAuthor {
  readonly name: string
  readonly organization?: string
}

export function reportMarkdown(
  pack: Pack,
  card: Proposal,
  mode: Mode,
  t: TranslationDictionary,
  author?: ReportAuthor
) {
  const { profile, capturedOn, recommendationKey } = pack.meta
  const i = t.integration
  const n = card.evidence.counts
  const authorLine = author?.name
    ? [
        `${t.auth.reportPreparedBy}: ${plain(author.name)}`,
        author.organization ? `${t.auth.reportOrganization}: ${plain(author.organization)}` : ''
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const targetMod = card.place.moduleId
    ? pack.evidence.modules.find((m) => m.id === card.place.moduleId)
    : undefined
  const moduleLine = targetMod ? `${t.recommendation.targetModuleLabel}: ${plain(targetMod.title)}` : ''
  return ['# ' + plain(card.label), plain(profile.region) + ' · ' + plain(profile.specialtyCode) + ' · ' + plain(capturedOn),
    moduleLine,
    authorLine,
    i.release + ' · ' + recommendationKey, mode === 'manual' ? i.manual : mode === 'defense' ? i.defense + ' · ' + defenseLabel(pack, t) : i.priority,
    i.verified + ' ' + n.verifiedEmployers + ' · ' + i.active + ' ' + n.activeEmployers + ' · ' + t.overview.kpiEmployers + ' ' + n.publishers + ' · ' + i.groups + ' ' + n.groups,
    plain(card.reason), plain(card.limitation ?? ''), ...card.place.before?.map(b =>
      '## ' + t.recommendation.beforeLabel + ' · ' + plain(b.title) + '\n' + plain(b.outcome.text) + '\n' + plain(b.outcome.criterion)) ?? [],
    '## ' + t.recommendation.afterLabel, plain(card.addition?.outcome ?? ''), plain(card.addition?.criterion ?? ''),
    ...card.evidence.quotes.map(q => {
      const v = pack.evidence.vacancies.find(v => v.id === q.sourceId)!
      return [plain(q.sourceId), plain(v.employer), t.statuses[v.publisherRole], t.statuses[v.status],
        plain(v.capturedOn), plain(q.quote), safeUrl(v.sourceUrl) ? v.sourceUrl : plain(v.sourceUrl)].join(' · ')
    }), ...card.evidence.reviews.map(q => t.statuses[q.origin] + ' · ' + plain(q.sourceId) + ' · ' + plain(q.quote)),
    card.student ? handout(card.student, [], t) : ''].filter(Boolean).join('\n\n')
}
export function download(text:string,name:string){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}))
  link.download=name
  link.click()
  const release = URL.revokeObjectURL.bind(URL)
  setTimeout(() => release(link.href), 1000)
}
