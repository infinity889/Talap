import { useMemo, useState } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import StatusBadge from '../components/StatusBadge';

export default function HomePage({
  lang = 'ru',
  analyticsState,
  dataSource,
  onOpenSkill,
}) {
  const [statusFilter, setStatusFilter] = useState('all');

  const { metrics, skills, topDeficitSkills } = analyticsState;

  const filteredSkills = useMemo(() => {
    if (statusFilter === 'all') return skills;
    return skills.filter((s) => s.coverage_status === statusFilter);
  }, [skills, statusFilter]);

  const counts = useMemo(() => {
    return {
      all: skills.length,
      missing: skills.filter((s) => s.coverage_status === 'missing').length,
      partial: skills.filter((s) => s.coverage_status === 'partial').length,
      covered: skills.filter((s) => s.coverage_status === 'covered').length,
    };
  }, [skills]);

  const prioritySkill = topDeficitSkills[0] || skills[0];

  const t =
    lang === 'kk'
      ? {
          heroTitle: 'Еңбек нарығы деректері бойынша оқу модульдерін жаңарту',
          heroSubtitle:
            'Автоматтандыру және басқару (БӨАжА) - ОЖЖ 2024-2025 | APEC PetroTechnic',
          heroBtn: 'Дағдылар талдауын ашу',
          previewTitle: 'ТОП-4 тапшы дағды',
          previewEmployers: 'Комп.',
          mVacancies: 'Вакансиялар',
          mCompanies: 'Бірегей компаниялар',
          mDuplicates: 'Жойылған дубльдер',
          mDeficits: 'Тапшы дағдылар',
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
          heroBtn: 'Открыть разбор навыков',
          previewTitle: 'Топ-4 дефицитных навыков',
          previewEmployers: 'Компаний',
          mVacancies: 'Вакансий',
          mCompanies: 'Уникальных компаний',
          mDuplicates: 'Удалено дублей',
          mDeficits: 'Дефицитных навыков',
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
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6472]">
              <span className="font-mono font-semibold text-[#1E3A5F]">
                07140900
              </span>
              <span>-</span>
              <span>{t.heroSubtitle}</span>
            </div>
            <h1 className="text-xl font-semibold text-[#1A222C] leading-snug">
              {t.heroTitle}
            </h1>
            <p className="text-xs text-[#5A6472]">
              Источник: {dataSource === 'supabase' ? 'Supabase DB' : 'Демо-данные (mockData)'}
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => prioritySkill && onOpenSkill(prioritySkill.id)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer transition-colors"
            >
              <span>{t.heroBtn}</span>
              <IconArrowRight size={15} stroke={1.5} />
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#D9DDE3] bg-[#F4F5F7] flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[#1A222C]">
              {t.previewTitle}
            </h2>
            <span className="font-mono text-xs text-[#5A6472]">
              {t.previewEmployers}
            </span>
          </div>
          <div className="divide-y divide-[#E6E9EE] flex-1">
            {topDeficitSkills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => onOpenSkill(skill.id)}
                className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F4F5F7] cursor-pointer transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium text-[#1A222C] truncate">
                    {skill.canonical_name}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[#5A6472]">
                      {skill.moduleCode}
                    </span>
                    <StatusBadge status={skill.coverage_status} lang={lang} />
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[#1E3A5F] shrink-0">
                  {skill.uniqueEmployersCount}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#D9DDE3]">
        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
          <span className="text-xs text-[#5A6472]">{t.mVacancies}</span>
          <span className="font-mono text-lg font-semibold text-[#1A222C]">
            {metrics.totalAnnouncements}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
          <span className="text-xs text-[#5A6472]">{t.mCompanies}</span>
          <span className="font-mono text-lg font-semibold text-[#1E3A5F]">
            {metrics.uniqueEmployers}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
          <span className="text-xs text-[#5A6472]">{t.mDuplicates}</span>
          <span className="font-mono text-lg font-semibold text-[#5A6472]">
            {metrics.filteredDuplicates}
          </span>
        </div>
        <div className="px-5 py-3.5 flex items-baseline justify-between gap-2">
          <span className="text-xs text-[#5A6472]">{t.mDeficits}</span>
          <span className="font-mono text-lg font-semibold text-[#B44332]">
            {metrics.deficitSkillsCount}
          </span>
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
                className={`px-2.5 py-1 text-xs font-medium border rounded-[2px] cursor-pointer transition-colors ${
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
                <th className="py-2.5 px-4">{t.colSkill}</th>
                <th className="py-2.5 px-4">{t.colSynonyms}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colModule}</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">
                  {t.colCompanies}
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E9EE]">
              {filteredSkills.map((skill) => (
                <tr
                  key={skill.id}
                  onClick={() => onOpenSkill(skill.id)}
                  className="hover:bg-[#F4F5F7] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-medium text-[#1A222C]">
                    {skill.canonical_name}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5A6472]">
                    {(skill.synonyms_list || []).slice(0, 3).join(', ')}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#1E3A5F] whitespace-nowrap">
                    {skill.moduleCode}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1A222C] text-right whitespace-nowrap">
                    {skill.uniqueEmployersCount}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusBadge status={skill.coverage_status} lang={lang} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
