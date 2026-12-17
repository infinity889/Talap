import { useEffect, useState } from 'react'
import { DEMO_SNAPSHOT } from './data/demo-snapshot'
import { parseUploadedSnapshot } from './lib/snapshot-adapter'
import { I18nProvider } from './i18n/use-i18n'
import { pickPriorityRecommendation } from './lib/demand'
import type { NavTab, TalapSnapshot, UserRole } from './types/talap'
import { AppShell } from './components/layout/app-shell'
import { SnapshotUploadDialog } from './components/layout/snapshot-upload-dialog'
import { CurriculumEditView } from './components/views/curriculum-edit-view'
import { DemandView } from './components/views/demand-view'
import { InstructorStandView } from './components/views/instructor-stand-view'
import { MethodologistOverview } from './components/views/methodologist-overview'
import { SourcesView } from './components/views/sources-view'

function initialSnapshot() {
  const data = document.getElementById('talap-analysis')?.textContent
  if (!data) return DEMO_SNAPSHOT
  const result = parseUploadedSnapshot(data, 'Qwen3 · skill-evidence.json', DEMO_SNAPSHOT)
  if (!result.ok) throw Error(result.error)
  return result.snapshot
}

const DEFAULT_TAB_BY_ROLE: Record<UserRole, NavTab> = {
  methodologist: 'gaps',
  instructor: 'stand-tasks',
  analyst: 'demand'
}

const ROLE_BY_TAB: Record<NavTab, UserRole> = {
  gaps: 'methodologist',
  'curriculum-edit': 'methodologist',
  'stand-tasks': 'instructor',
  demand: 'analyst',
  sources: 'analyst'
}

function TalapWorkspace() {
  const [snapshot, setSnapshot] = useState<TalapSnapshot>(initialSnapshot)
  const [activeRole, setActiveRole] = useState<UserRole>('methodologist')
  const [activeTab, setActiveTab] = useState<NavTab>('gaps')
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(() =>
    pickPriorityRecommendation(snapshot)
  )
  const [uploadOpen, setUploadOpen] = useState(false)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0
    }
  }, [activeRole, activeTab])

  const handleSelectRole = (role: UserRole) => {
    setActiveRole(role)
    if (ROLE_BY_TAB[activeTab] !== role) {
      setActiveTab(DEFAULT_TAB_BY_ROLE[role])
    }
  }

  const handleOpenCurriculumEdit = (conceptId: string) => {
    setSelectedConceptId(conceptId)
    setActiveRole('methodologist')
    setActiveTab('curriculum-edit')
  }

  const handleInspectInAnalyst = (conceptId: string) => {
    setSelectedConceptId(conceptId)
    setActiveRole('analyst')
    setActiveTab('demand')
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
        activeRole={activeRole}
        onSelectRole={handleSelectRole}
        profile={snapshot.profile}
        vacanciesCount={snapshot.vacancies.length}
        onOpenUpload={() => setUploadOpen(true)}
        onResetDemo={handleResetDemo}
      >
        {activeTab === 'gaps' && (
          <MethodologistOverview
            snapshot={snapshot}
            onOpenCurriculumEdit={handleOpenCurriculumEdit}
            onInspectInAnalyst={handleInspectInAnalyst}
          />
        )}

        {activeTab === 'curriculum-edit' && (
          <CurriculumEditView
            snapshot={snapshot}
            selectedConceptId={selectedConceptId}
            onSelectConcept={setSelectedConceptId}
            onBack={() => setActiveTab('gaps')}
          />
        )}

        {activeTab === 'stand-tasks' && (
          <InstructorStandView
            snapshot={snapshot}
            selectedConceptId={selectedConceptId}
            onSelectConcept={setSelectedConceptId}
          />
        )}

        {activeTab === 'demand' && (
          <DemandView
            snapshot={snapshot}
            selectedConceptId={selectedConceptId}
            onSelectConcept={setSelectedConceptId}
            onOpenRecommendation={handleOpenCurriculumEdit}
            onOpenSources={() => setActiveTab('sources')}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesView snapshot={snapshot} onBack={() => setActiveTab('demand')} />
        )}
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
