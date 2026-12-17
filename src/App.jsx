import { useEffect, useMemo, useState } from 'react';
import { IconBook, IconPlus, IconX } from '@tabler/icons-react';
import Footer from './components/Footer';
import Header from './components/Header';
import LegalModal from './components/LegalModal';
import Skeleton from './components/Skeleton';
import {
  INITIAL_MODULES,
  INITIAL_UPDATE_PROPOSALS,
  INITIAL_VACANCIES,
  METHODOLOGY_CONTENT,
} from './data/mockData';
import HomePage from './pages/HomePage';
import ModuleUpdatePage from './pages/ModuleUpdatePage';
import SkillAnalysisPage from './pages/SkillAnalysisPage';
import {
  analyzeSkillMatrix,
  createVacancyRecord,
  fetchPortalData,
} from './services/analytics';

export default function App() {
  const [lang, setLang] = useState('ru');
  const [activePage, setActivePage] = useState('home');
  const [loading, setLoading] = useState(true);
  const [vacancies, setVacancies] = useState(INITIAL_VACANCIES);
  const [modules, setModules] = useState(INITIAL_MODULES);
  const [proposals, setProposals] = useState(INITIAL_UPDATE_PROPOSALS);
  const [dataSource, setDataSource] = useState('local');

  const [selectedModuleCode, setSelectedModuleCode] = useState('ПМ 02');
  const [prefilledSkill, setPrefilledSkill] = useState('');

  const [legalDoc, setLegalDoc] = useState(null);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isAddVacancyOpen, setIsAddVacancyOpen] = useState(false);

  const [vacancyForm, setVacancyForm] = useState({
    company: '',
    title: '',
    source: 'enbek.kz',
    url: '',
    requirements: '',
    skillsText: '',
  });
  const [submittingVacancy, setSubmittingVacancy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPortalData().then((res) => {
      if (!active) return;
      setVacancies(res.vacancies);
      setModules(res.modules);
      setProposals(res.proposals);
      setDataSource(res.dataSource);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const analysis = useMemo(
    () => analyzeSkillMatrix(vacancies, modules),
    [vacancies, modules]
  );

  const handleSelectModuleFromHome = (code) => {
    setSelectedModuleCode(code);
    setPrefilledSkill('');
    setActivePage('modules');
  };

  const handleProposeUpdate = (moduleCode, skill) => {
    setSelectedModuleCode(moduleCode);
    setPrefilledSkill(skill);
    setActivePage('modules');
  };

  const handleAddProposal = (newProposal) => {
    setProposals((prev) => [
      {
        id: `prop-${Date.now()}`,
        status: 'draft',
        ...newProposal,
      },
      ...prev,
    ]);
  };

  const handleCreateVacancy = async (e) => {
    e.preventDefault();
    if (!vacancyForm.company.trim() || !vacancyForm.title.trim()) return;
    setSubmittingVacancy(true);
    const parsedSkills = vacancyForm.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { record } = await createVacancyRecord({
      company: vacancyForm.company,
      title: vacancyForm.title,
      source: vacancyForm.source,
      url: vacancyForm.url || 'https://www.enbek.kz/',
      requirements: vacancyForm.requirements,
      skills: parsedSkills,
    });

    setVacancies((prev) => [record, ...prev]);
    setVacancyForm({
      company: '',
      title: '',
      source: 'enbek.kz',
      url: '',
      requirements: '',
      skillsText: '',
    });
    setSubmittingVacancy(false);
    setIsAddVacancyOpen(false);
  };

  const methodology = METHODOLOGY_CONTENT[lang] || METHODOLOGY_CONTENT.ru;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#1A222C]">
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        lang={lang}
        onToggleLang={setLang}
        onOpenMethodology={() => setIsMethodologyOpen(true)}
        onOpenAddVacancy={() => setIsAddVacancyOpen(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <Skeleton rows={5} />
        ) : activePage === 'home' ? (
          <HomePage
            lang={lang}
            modules={modules}
            vacancies={vacancies}
            analysis={analysis}
            dataSource={dataSource}
            onNavigate={setActivePage}
            onSelectModule={handleSelectModuleFromHome}
          />
        ) : activePage === 'analysis' ? (
          <SkillAnalysisPage
            lang={lang}
            analysis={analysis}
            onOpenAddVacancy={() => setIsAddVacancyOpen(true)}
            onProposeUpdate={handleProposeUpdate}
          />
        ) : (
          <ModuleUpdatePage
            lang={lang}
            modules={modules}
            proposals={proposals}
            analysis={analysis}
            selectedModuleCode={selectedModuleCode}
            prefilledSkill={prefilledSkill}
            onSelectModuleCode={setSelectedModuleCode}
            onAddProposal={handleAddProposal}
          />
        )}
      </main>

      <Footer lang={lang} onOpenLegal={(type) => setLegalDoc(type)} />

      <LegalModal
        isOpen={Boolean(legalDoc)}
        docType={legalDoc}
        lang={lang}
        onClose={() => setLegalDoc(null)}
      />

      {isMethodologyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A222C]/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsMethodologyOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#FFFFFF] border border-[#D9DDE3] rounded-[4px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D9DDE3] bg-[#F4F5F7]">
              <div className="flex items-center gap-2 text-[#1E3A5F]">
                <IconBook size={18} stroke={1.5} />
                <h2 className="text-base font-semibold">{methodology.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsMethodologyOpen(false)}
                className="p-1 text-[#5A6472] hover:text-[#1A222C] hover:bg-[#E6E9EE] rounded-[2px] cursor-pointer"
              >
                <IconX size={18} stroke={1.5} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm text-[#1A222C]">
              {methodology.sections.map((sec) => (
                <div key={sec.heading} className="space-y-1">
                  <h3 className="font-semibold text-[#1E3A5F]">{sec.heading}</h3>
                  <p className="text-[#5A6472] leading-relaxed">{sec.body}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end px-5 py-3 border-t border-[#D9DDE3] bg-[#F4F5F7]">
              <button
                type="button"
                onClick={() => setIsMethodologyOpen(false)}
                className="px-4 py-1.5 text-sm font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer"
              >
                {lang === 'kk' ? 'Түсінікті' : 'Закрыть'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isAddVacancyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A222C]/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsAddVacancyOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#FFFFFF] border border-[#D9DDE3] rounded-[4px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D9DDE3] bg-[#F4F5F7]">
              <div className="flex items-center gap-2 text-[#1E3A5F]">
                <IconPlus size={18} stroke={1.5} />
                <h2 className="text-base font-semibold">
                  {lang === 'kk' ? 'Жаңа вакансия қосу' : 'Добавить вакансию'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddVacancyOpen(false)}
                className="p-1 text-[#5A6472] hover:text-[#1A222C] hover:bg-[#E6E9EE] rounded-[2px] cursor-pointer"
              >
                <IconX size={18} stroke={1.5} />
              </button>
            </div>
            <form onSubmit={handleCreateVacancy} className="p-5 space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5A6472]">
                    Компания
                  </label>
                  <input
                    type="text"
                    required
                    value={vacancyForm.company}
                    onChange={(e) =>
                      setVacancyForm((f) => ({ ...f, company: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] focus:outline-none focus:border-[#1E3A5F]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5A6472]">
                    Должность
                  </label>
                  <input
                    type="text"
                    required
                    value={vacancyForm.title}
                    onChange={(e) =>
                      setVacancyForm((f) => ({ ...f, title: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] focus:outline-none focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5A6472]">
                    Источник
                  </label>
                  <select
                    value={vacancyForm.source}
                    onChange={(e) =>
                      setVacancyForm((f) => ({ ...f, source: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] focus:outline-none focus:border-[#1E3A5F]"
                  >
                    <option value="enbek.kz">enbek.kz</option>
                    <option value="hh.kz">hh.kz</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5A6472]">
                    Ссылка на вакансию
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={vacancyForm.url}
                    onChange={(e) =>
                      setVacancyForm((f) => ({ ...f, url: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 font-mono text-xs bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] focus:outline-none focus:border-[#1E3A5F]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#5A6472]">
                  Ключевые навыки (через запятую)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Siemens TIA Portal, Взрывозащита Ex, HART-коммуникатор"
                  value={vacancyForm.skillsText}
                  onChange={(e) =>
                    setVacancyForm((f) => ({ ...f, skillsText: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#5A6472]">
                  Требования и обязанности
                </label>
                <textarea
                  rows={3}
                  value={vacancyForm.requirements}
                  onChange={(e) =>
                    setVacancyForm((f) => ({
                      ...f,
                      requirements: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-1.5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddVacancyOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#5A6472] border border-[#D9DDE3] hover:bg-[#F4F5F7] rounded-[2px] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submittingVacancy}
                  className="px-4 py-1.5 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer disabled:opacity-60"
                >
                  {submittingVacancy ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
