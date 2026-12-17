import { useEffect, useMemo, useState } from 'react';
import {
  IconAlertTriangle,
  IconBook,
  IconCheck,
  IconPlus,
  IconX,
} from '@tabler/icons-react';
import Footer from './components/Footer';
import Header from './components/Header';
import LegalModal from './components/LegalModal';
import Skeleton from './components/Skeleton';
import {
  INITIAL_MENTOR_REVIEWS,
  INITIAL_MODULES,
  INITIAL_MODULE_PROPOSALS,
  INITIAL_SKILLS,
  INITIAL_SKILL_EVIDENCE,
  INITIAL_VACANCIES,
  METHODOLOGY_CONTENT,
} from './data/mockData';
import HomePage from './pages/HomePage';
import ModuleUpdatePage from './pages/ModuleUpdatePage';
import SkillAnalysisPage from './pages/SkillAnalysisPage';
import {
  buildAnalyticsState,
  createVacancyRecord,
  fetchPortalData,
} from './services/analytics';

export default function App() {
  const [lang, setLang] = useState('ru');
  const [activePage, setActivePage] = useState('home');
  const [loading, setLoading] = useState(true);

  const [modules, setModules] = useState(INITIAL_MODULES);
  const [vacancies, setVacancies] = useState(INITIAL_VACANCIES);
  const [mentorReviews, setMentorReviews] = useState(INITIAL_MENTOR_REVIEWS);
  const [skills, setSkills] = useState(INITIAL_SKILLS);
  const [skillEvidence, setSkillEvidence] = useState(INITIAL_SKILL_EVIDENCE);
  const [proposals, setProposals] = useState(INITIAL_MODULE_PROPOSALS);
  const [dataSource, setDataSource] = useState('mock');

  const [selectedSkillId, setSelectedSkillId] = useState(1);
  const [selectedProposalId, setSelectedProposalId] = useState(1);

  const [legalDoc, setLegalDoc] = useState(null);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isAddVacancyOpen, setIsAddVacancyOpen] = useState(false);

  const [vacancyForm, setVacancyForm] = useState({
    company: '',
    title: '',
    source: 'enbek.kz',
    url: '',
    requirements: '',
  });
  const [submittingVacancy, setSubmittingVacancy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    fetchPortalData().then((res) => {
      if (!active) return;
      setModules(res.modules);
      setVacancies(res.vacancies);
      setMentorReviews(res.mentorReviews);
      setSkills(res.skills);
      setSkillEvidence(res.skillEvidence);
      setProposals(res.proposals);
      setDataSource(res.dataSource);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const analyticsState = useMemo(
    () =>
      buildAnalyticsState({
        modules,
        vacancies,
        mentorReviews,
        skills,
        skillEvidence,
        proposals,
      }),
    [modules, vacancies, mentorReviews, skills, skillEvidence, proposals]
  );

  const handleOpenSkill = (skillId) => {
    setSelectedSkillId(skillId);
    setActivePage('analysis');
  };

  const handleOpenModuleProposal = (moduleId, skillId) => {
    const matched =
      proposals.find((p) => p.skill_id === skillId) ||
      proposals.find((p) => p.module_id === moduleId) ||
      proposals[0];
    if (matched) {
      setSelectedProposalId(matched.id);
    }
    setActivePage('modules');
  };

  const handleCreateVacancy = async (e) => {
    e.preventDefault();
    if (!vacancyForm.company.trim() || !vacancyForm.title.trim()) return;
    setSubmittingVacancy(true);

    const { record, isDuplicate } = await createVacancyRecord(
      {
        company: vacancyForm.company,
        title: vacancyForm.title,
        source: vacancyForm.source,
        url: vacancyForm.url,
        requirements: vacancyForm.requirements,
      },
      vacancies
    );

    setVacancies((prev) => [record, ...prev]);
    setNotice(
      isDuplicate
        ? {
            type: 'duplicate',
            text: 'Обнаружен дубль, в статистику не добавлено',
          }
        : {
            type: 'success',
            text: 'Вакансия добавлена, показатели на странице обновлены',
          }
    );
    setVacancyForm({
      company: '',
      title: '',
      source: 'enbek.kz',
      url: '',
      requirements: '',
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
        {notice && (
          <div
            role="status"
            className={`no-print mb-4 px-4 py-3 border rounded-[2px] flex items-center justify-between gap-3 text-sm ${
              notice.type === 'duplicate'
                ? 'bg-[#FEF7EC] border-[#E5C799] text-[#8A5300]'
                : 'bg-[#EDF6F1] border-[#B7DEC9] text-[#2B6E4E]'
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === 'duplicate' ? (
                <IconAlertTriangle size={17} stroke={1.5} />
              ) : (
                <IconCheck size={17} stroke={1.5} />
              )}
              <span className="font-medium">{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Закрыть уведомление"
              className="p-1 hover:bg-[#1A222C]/5 rounded-[2px] cursor-pointer"
            >
              <IconX size={15} stroke={1.5} />
            </button>
          </div>
        )}
        {loading ? (
          <Skeleton rows={5} />
        ) : activePage === 'home' ? (
          <HomePage
            lang={lang}
            analyticsState={analyticsState}
            dataSource={dataSource}
            onOpenSkill={handleOpenSkill}
            onOpenModules={() => setActivePage('modules')}
          />
        ) : activePage === 'analysis' ? (
          <SkillAnalysisPage
            lang={lang}
            analyticsState={analyticsState}
            selectedSkillId={selectedSkillId}
            onSelectSkillId={setSelectedSkillId}
            onBackHome={() => setActivePage('home')}
            onOpenModuleProposal={handleOpenModuleProposal}
          />
        ) : (
          <ModuleUpdatePage
            lang={lang}
            analyticsState={analyticsState}
            selectedProposalId={selectedProposalId}
            onSelectProposalId={setSelectedProposalId}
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
                  Требования и обязанности
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Например: диагностика ПЛК Siemens, проверка токовой петли 4-20 мА, взрывозащита Ex..."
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
