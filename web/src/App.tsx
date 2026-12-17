import { useEffect, useMemo, useState } from 'react'
import { DEMO_SNAPSHOT } from './data/demo-snapshot'
import { parseUploadedSnapshot } from './lib/snapshot-adapter'
import { I18nProvider } from './i18n/use-i18n'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS, pickPriorityRecommendation } from './lib/demand'
import type { NavTab, TalapSnapshot } from './types/talap'
import { AppShell } from './components/layout/app-shell'
import { SnapshotUploadDialog } from './components/layout/snapshot-upload-dialog'
import { CurriculumView } from './components/views/curriculum-view'
import { DemandView } from './components/views/demand-view'
import { OverviewView } from './components/views/overview-view'
import { RecommendationView } from './components/views/recommendation-view'
import { SourcesView } from './components/views/sources-view'

function initialSnapshot() {
  const data = document.getElementById('talap-analysis')?.textContent
  if (!data) return DEMO_SNAPSHOT
  const result = parseUploadedSnapshot(data, 'Qwen3 · skill-evidence.json', DEMO_SNAPSHOT)
  if (!result.ok) throw Error(result.error)
  return result.snapshot
}

function TalapWorkspace() {
  const [snapshot, setSnapshot] = useState<TalapSnapshot>(initialSnapshot)
  const [activeTab, setActiveTab] = useState<NavTab>('overview')
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(() =>
    pickPriorityRecommendation(snapshot)
  )
  const [uploadOpen, setUploadOpen] = useState(false)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0
    }
  }, [activeTab])

  const skillCount = useMemo(
    () => computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS).length,
    [snapshot]
  )

  const handleInspectSkill = (conceptId: string) => {
    setSelectedConceptId(conceptId)
    setActiveTab('demand')
  }

  const handleOpenRecommendation = (conceptId: string) => {
    setSelectedConceptId(conceptId)
    setActiveTab('recommendation')
  }

  const handleSnapshotLoaded = (nextSnapshot: TalapSnapshot) => {
    setSnapshot(nextSnapshot)
    setSelectedConceptId(pickPriorityRecommendation(nextSnapshot))
  }

  const handleResetDemo = () => {
    setSnapshot(DEMO_SNAPSHOT)
    setSelectedConceptId(pickPriorityRecommendation(DEMO_SNAPSHOT))
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={snapshot.profile}
        counts={{
          skills: skillCount,
          modules: snapshot.modules.length,
          recommendations: snapshot.recommendations.length,
          sources: snapshot.vacancies.length + snapshot.reviews.length
        }}
        onOpenUpload={() => setUploadOpen(true)}
        onResetDemo={handleResetDemo}
      >
        {activeTab === 'overview' && (
          <OverviewView
            snapshot={snapshot}
            onNavigate={setActiveTab}
            onInspectSkill={handleInspectSkill}
            onOpenRecommendation={handleOpenRecommendation}
          />
        )}

        {activeTab === 'demand' && (
          <DemandView
            snapshot={snapshot}
            selectedConceptId={selectedConceptId}
            onSelectConcept={setSelectedConceptId}
            onOpenRecommendation={handleOpenRecommendation}
          />
        )}

        {activeTab === 'curriculum' && (
          <CurriculumView
            snapshot={snapshot}
            onInspectSkill={handleInspectSkill}
            onOpenRecommendation={handleOpenRecommendation}
          />
        )}

        {activeTab === 'recommendation' && (
          <RecommendationView
            snapshot={snapshot}
            selectedConceptId={selectedConceptId}
            onSelectConcept={setSelectedConceptId}
          />
        )}

        {activeTab === 'sources' && <SourcesView snapshot={snapshot} />}
      </AppShell>

      <SnapshotUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        baseSnapshot={DEMO_SNAPSHOT}
        onSnapshotLoaded={handleSnapshotLoaded}
      />
    </>
  )
}

export function App() {
  return (
    <I18nProvider>
      <TalapWorkspace />
    </I18nProvider>
  )
}
