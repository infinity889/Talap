import { useMemo, useState } from 'react';
import { IconArrowRight, IconChevronRight } from '@tabler/icons-react';
import StatusBadge from '../components/StatusBadge';

export default function HomePage({
  lang = 'ru',
  analyticsState,
  dataSource,
  onOpenSkill,
  onOpenModules,
}) {
  const [statusFilter, setStatusFilter] = useState('all');

  const { metrics, skills, topDeficitSkills } = analyticsState;

  const filteredSkills = useMemo(() => {
    if (statusFilter === 'all') return skills;
    return skills.filter((s) => s.coverage_status === statusFilter);
  }, [skills, statusFilter]);

  const counts = useMemo(() => {
    const total = Math.max(skills.length, 1);
    const missing = skills.filter((s) => s.coverage_status === 'missing').length;
    const partial = skills.filter((s) => s.coverage_status === 'partial').length;
    const covered = skills.filter((s) => s.coverage_status === 'covered').length;
    return {
      all: skills.length,
      missing,
      partial,
      covered,
      coveredPct: Math.round((covered / total) * 100),
      partialPct: Math.round((partial / total) * 100),
      missingPct: Math.max(0, 100 - Math.round((covered / total) * 100) - Math.round((partial / total) * 100)),
    };
  }, [skills]);

  const maxEmployers = useMemo(() => {
    return Math.max(...skills.map((s) => s.uniqueEmployersCount), 1);
  }, [skills]);

  const prioritySkill = topDeficitSkills[0] || skills[0];

  const t =
    lang === 'kk'
      ? {
          heroTitle: 'Еңбек нарығы деректері бойынша оқу модульдерін жаңарту',
          heroSubtitle:
            'Автоматтандыру және басқару (БӨАжА) - ОЖЖ 2024-2025 | APEC PetroTechnic',
          coverageTitle: 'ОЖЖ дағдыларын қамту құрылымы',
          heroBtn: 'Дағдылар талдауын ашу',
          modulesBtn: 'Модульдерді жаңарту',
          previewTitle: 'Назар аударуды қажет етеді (ТОП-4)',
          previewEmployers: 'Комп.',
          mVacancies: 'Вакансиялар',
          mVacanciesNote: 'Барлық жиналған жазбалар',
          mCompanies: 'Бірегей компаниялар',
          mCompaniesNote: 'Дубльдерді есептемегенде',
          mDuplicates: 'Жойылған дубльдер',
          mDuplicatesNote: 'Автоматты сүзгілеу',
          mDeficits: 'Тапшы дағдылар',
          mDeficitsNote: 'ОЖЖ жаңартуды қажет етеді',
          registryTitle: 'Кәсіби дағдылар тізілімі',
          filterAll: 'Барлығы',
          filterMissing: 'Тапшылық',
          filterPartial: 'Ішінара',
          filterCovered: 'Қамтылған',
          colSkill: 'Канондық дағды',
          colSynonyms: 'Синонимдер',
          colModule: 'ОЖЖ модулі',
          colCompanies: 'Бірегей компаниялар',
          colStatus: 'Мәртебе',
        }
      : {
          heroTitle: 'Актуализация учебных модулей по данным рынка труда',
          heroSubtitle:
            'Автоматизация и управление (КИПиА) - РУП 2024-2025 | APEC PetroTechnic',
          coverageTitle: 'Структура покрытия требований в РУП',
          heroBtn: 'Открыть разбор навыков',
          modulesBtn: 'Обновление модуля',
          previewTitle: 'Требуют внимания (Топ-4 дефицита)',
          previewEmployers: 'Компаний',
          mVacancies: 'Вакансий',
          mVacanciesNote: 'Всего в базе мониторинга',
          mCompanies: 'Уникальных компаний',
          mCompaniesNote: 'Без учета повторов',
          mDuplicates: 'Удалено дублей',
          mDuplicatesNote: 'Повторные публикации',
          mDeficits: 'Дефицитных навыков',
          mDeficitsNote: 'Требуют обновления РУП',
          registryTitle: 'Реестр навыков специальности',
          filterAll: 'Все',
          filterMissing: 'Дефицит',
          filterPartial: 'Частично',
          filterCovered: 'Покрыто',
          colSkill: 'Канонический навык',
          colSynonyms: 'Синонимы',
          colModule: 'Модуль РУП',
          colCompanies: 'Уникальных компаний',
          colStatus: 'Статус',
        };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6472]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-[#1E3A5F] bg-[#F4F5F7] border border-[#D9DDE3] px-2 py-0.5 rounded-[2px]">
                  07140100
                </span>
                <span>{t.heroSubtitle}</span>
              </div>
              <span className="font-mono text-[11px] text-[#5A6472]">
                {dataSource === 'supabase' ? 'Supabase DB' : 'Демо-данные'}
              </span>
            </div>

            <h1 className="text-2xl font-semibold text-[#1A222C] leading-tight">
              {t.heroTitle}
            </h1>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5A6472]">{t.coverageTitle}</span>
              <span className="font-mono text-[#1A222C]">
                <span className="text-[#2B6E4E] font-medium">{counts.coveredPct}%</span>
                {' / '}
                <span className="text-[#8A5300] font-medium">{counts.partialPct}%</span>
                {' / '}
                <span className="text-[#B44332] font-medium">{counts.missingPct}%</span>
              </span>
            </div>
            <div className="w-full h-2 bg-[#E6E9EE] rounded-[2px] overflow-hidden flex">
              <div className="h-full bg-[#2B6E4E]" style={{ width: `${counts.coveredPct}%` }} />
              <div className="h-full bg-[#D99B26]" style={{ width: `${counts.partialPct}%` }} />
              <div className="h-full bg-[#B44332]" style={{ width: `${counts.missingPct}%` }} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => prioritySkill && onOpenSkill(prioritySkill.id)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer"
            >
              <span>{t.heroBtn}</span>
              <IconArrowRight size={15} stroke={1.5} />
            </button>
            <button
              type="button"
              onClick={onOpenModules}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#FFFFFF] text-[#1E3A5F] border border-[#D9DDE3] hover:bg-[#F4F5F7] rounded-[2px] cursor-pointer"
            >
              <span>{t.modulesBtn}</span>
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#D9DDE3] bg-[#F4F5F7] flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#1A222C]">
              {t.previewTitle}
            </h2>
            <span className="font-mono text-[11px] text-[#5A6472]">
              {t.previewEmployers}
            </span>
          </div>
          <div className="divide-y divide-[#E6E9EE] flex-1">
            {topDeficitSkills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => onOpenSkill(skill.id)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F4F5F7] cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-[#1E3A5F] bg-[#F4F5F7] border border-[#D9DDE3] px-1.5 py-0.5 rounded-[2px] shrink-0 mt-0.5">
                    {skill.moduleCode}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-medium text-[#1A222C] truncate">
                      {skill.canonical_name}
                    </p>
                    <StatusBadge status={skill.coverage_status} lang={lang} />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-sm font-semibold text-[#1E3A5F]">
                    {skill.uniqueEmployersCount}
                  </span>
                  <IconChevronRight size={14} stroke={1.5} className="text-[#5A6472]" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#D9DDE3]">
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs text-[#5A6472]">{t.mVacancies}</p>
          <p className="font-mono text-2xl font-semibold text-[#1A222C]">
            {metrics.totalAnnouncements}
          </p>
          <p className="text-[11px] text-[#5A6472]">{t.mVacanciesNote}</p>
        </div>
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs text-[#5A6472]">{t.mCompanies}</p>
          <p className="font-mono text-2xl font-semibold text-[#1E3A5F]">
            {metrics.uniqueEmployers}
          </p>
          <p className="text-[11px] text-[#5A6472]">{t.mCompaniesNote}</p>
        </div>
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs text-[#5A6472]">{t.mDuplicates}</p>
          <p className="font-mono text-2xl font-semibold text-[#5A6472]">
            {metrics.filteredDuplicates}
          </p>
          <p className="text-[11px] text-[#5A6472]">{t.mDuplicatesNote}</p>
        </div>
        <div className="px-5 py-4 space-y-1">
          <p className="text-xs text-[#5A6472]">{t.mDeficits}</p>
          <p className="font-mono text-2xl font-semibold text-[#B44332]">
            {metrics.deficitSkillsCount}
          </p>
          <p className="text-[11px] text-[#5A6472]">{t.mDeficitsNote}</p>
        </div>
      </section>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D9DDE3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#1A222C]">
            {t.registryTitle}
          </h2>
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `${t.filterAll} (${counts.all})` },
              { id: 'missing', label: `${t.filterMissing} (${counts.missing})` },
              { id: 'partial', label: `${t.filterPartial} (${counts.partial})` },
              { id: 'covered', label: `${t.filterCovered} (${counts.covered})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`px-2.5 py-1 text-xs font-medium border rounded-[2px] cursor-pointer ${
                  statusFilter === item.id
                    ? 'bg-[#1E3A5F] text-[#FFFFFF] border-[#1E3A5F]'
                    : 'bg-[#FFFFFF] text-[#5A6472] border-[#D9DDE3] hover:bg-[#F4F5F7] hover:text-[#1A222C]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F4F5F7] border-b border-[#D9DDE3] text-xs font-medium text-[#5A6472]">
                <th className="py-2.5 px-5">{t.colSkill}</th>
                <th className="py-2.5 px-4">{t.colSynonyms}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colModule}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colCompanies}</th>
                <th className="py-2.5 px-5 whitespace-nowrap">{t.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E9EE]">
              {filteredSkills.map((skill) => {
                const barWidth = Math.round(
                  (skill.uniqueEmployersCount / maxEmployers) * 100
                );
                const barColor =
                  skill.coverage_status === 'covered'
                    ? 'bg-[#2B6E4E]'
                    : skill.coverage_status === 'partial'
                    ? 'bg-[#D99B26]'
                    : 'bg-[#B44332]';

                return (
                  <tr
                    key={skill.id}
                    onClick={() => onOpenSkill(skill.id)}
                    className="hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-medium text-[#1A222C]">
                      {skill.canonical_name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5A6472]">
                      {(skill.synonyms_list || []).slice(0, 3).join(', ')}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#1E3A5F] whitespace-nowrap">
                      {skill.moduleCode}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="w-16 h-1.5 bg-[#E6E9EE] rounded-[2px] overflow-hidden">
                          <div
                            className={`h-full ${barColor}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#1A222C]">
                          {skill.uniqueEmployersCount}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <StatusBadge status={skill.coverage_status} lang={lang} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
