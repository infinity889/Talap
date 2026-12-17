import { IconArrowRight, IconExternalLink } from '@tabler/icons-react';
import StatusBadge from '../components/StatusBadge';
import { SPECIALTY_META } from '../data/mockData';

export default function HomePage({
  lang = 'ru',
  modules,
  vacancies,
  analysis,
  dataSource,
  onNavigate,
  onSelectModule,
}) {
  const { summary } = analysis;
  const deficitRate = Math.max(0, 100 - summary.coverageRate);

  const t =
    lang === 'kk'
      ? {
          passportTitle: 'Оқу бағдарламасын жаңарту паспорты (ОЖЖ 2024-2025)',
          passportDesc:
            'Атырау облысының еңбек нарығындағы бос орындар талаптарын кәсіптік модульдермен (ПМ) салыстыру.',
          coverageLabel: 'ОЖЖ талаптарды қамту деңгейі',
          toAnalysis: 'Дағдылар талдауына өту',
          toModules: 'Модульдерді жаңарту',
          modulesTitle: 'Мамандықтың кәсіптік модульдері',
          colCode: 'Код',
          colModule: 'Модуль атауы',
          colHours: 'Сағат',
          colSkills: 'Дағдылар',
          colStatus: 'Мәртебе',
          metricsTitle: 'Өңірлік мониторинг көрсеткіштері',
          metricVacancies: 'Талданған вакансиялар',
          metricSkills: 'Бірегей дағдылар',
          metricCovered: 'Бағдарламада қамтылған',
          metricDeficit: 'Тапшылық дағдылар',
          metricSource: 'Дереккөз',
          vacanciesTitle: 'Өңірлік вакансиялар тізімі',
          skillsCount: 'дағды',
        }
      : {
          passportTitle: 'Паспорт обновления программы (РУП 2024-2025)',
          passportDesc:
            'Сопоставление актуальных требований работодателей Атырауской области с профессиональными модулями колледжа.',
          coverageLabel: 'Текущее покрытие требований рынка в РУП',
          toAnalysis: 'Перейти к анализу навыков',
          toModules: 'Обновление модулей',
          modulesTitle: 'Реестр профессиональных модулей специальности',
          colCode: 'Код',
          colModule: 'Наименование модуля',
          colHours: 'Часы',
          colSkills: 'Навыки',
          colStatus: 'Статус',
          metricsTitle: 'Сводка регионального мониторинга',
          metricVacancies: 'Проанализировано вакансий',
          metricSkills: 'Выделено ключевых навыков',
          metricCovered: 'Покрыто в программе',
          metricDeficit: 'Выявлено дефицитов',
          metricSource: 'Источник данных',
          vacanciesTitle: 'Вакансии работодателей региона',
          skillsCount: 'навыков',
        };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div className="lg:col-span-8 space-y-4">
        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6472]">
                <span className="font-mono text-[#1E3A5F] font-medium">
                  {SPECIALTY_META.code}
                </span>
                <span>-</span>
                <span>{SPECIALTY_META.college}</span>
                <span>-</span>
                <span>
                  {lang === 'kk' ? SPECIALTY_META.nameKk : SPECIALTY_META.nameRu}
                </span>
              </div>
              <h1 className="text-lg font-semibold text-[#1A222C]">
                {t.passportTitle}
              </h1>
              <p className="text-sm text-[#5A6472]">{t.passportDesc}</p>
            </div>
          </div>

          <div className="pt-1 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5A6472]">{t.coverageLabel}</span>
              <span className="font-mono font-medium text-[#1A222C]">
                {summary.coverageRate}% / {deficitRate}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#E6E9EE] rounded-[2px] overflow-hidden flex">
              <div
                className="h-full bg-[#2B6E4E]"
                style={{ width: `${summary.coverageRate}%` }}
              />
              <div
                className="h-full bg-[#B44332]"
                style={{ width: `${deficitRate}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer transition-colors"
            >
              <span>{t.toAnalysis}</span>
              <IconArrowRight size={15} stroke={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('modules')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#FFFFFF] text-[#1E3A5F] border border-[#D9DDE3] hover:bg-[#F4F5F7] rounded-[2px] cursor-pointer transition-colors"
            >
              <span>{t.toModules}</span>
            </button>
          </div>
        </section>

        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#D9DDE3] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1A222C]">
              {t.modulesTitle}
            </h2>
            <span className="font-mono text-xs text-[#5A6472]">
              {modules.length} ПМ
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F4F5F7] border-b border-[#D9DDE3] text-xs font-medium text-[#5A6472]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{t.colCode}</th>
                  <th className="py-2.5 px-4">{t.colModule}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    {t.colHours}
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    {t.colSkills}
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{t.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E9EE]">
                {modules.map((mod) => (
                  <tr
                    key={mod.code}
                    onClick={() => onSelectModule(mod.code)}
                    className="hover:bg-[#F4F5F7] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A5F] whitespace-nowrap">
                      {mod.code}
                    </td>
                    <td className="py-3 px-4 text-[#1A222C]">
                      {lang === 'kk' ? mod.titleKk : mod.titleRu}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5A6472] text-right whitespace-nowrap">
                      {mod.hoursTotal}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5A6472] text-right whitespace-nowrap">
                      {mod.coveredSkills.length}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={mod.status} lang={lang} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <aside className="lg:col-span-4 space-y-4">
        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px]">
          <div className="px-4 py-3 border-b border-[#D9DDE3]">
            <h2 className="text-sm font-semibold text-[#1A222C]">
              {t.metricsTitle}
            </h2>
          </div>
          <dl className="divide-y divide-[#E6E9EE] text-sm">
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <dt className="text-[#5A6472]">{t.metricVacancies}</dt>
              <dd className="font-mono font-semibold text-[#1A222C]">
                {summary.totalVacancies}
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <dt className="text-[#5A6472]">{t.metricSkills}</dt>
              <dd className="font-mono font-semibold text-[#1A222C]">
                {summary.totalSkills}
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <dt className="text-[#5A6472]">{t.metricCovered}</dt>
              <dd className="font-mono font-semibold text-[#2B6E4E]">
                {summary.coveredCount} ({summary.coverageRate}%)
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <dt className="text-[#5A6472]">{t.metricDeficit}</dt>
              <dd className="font-mono font-semibold text-[#B44332]">
                {summary.deficitCount}
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <dt className="text-[#5A6472]">{t.metricSource}</dt>
              <dd className="font-mono text-xs text-[#1E3A5F] bg-[#F4F5F7] border border-[#D9DDE3] px-2 py-0.5 rounded-[2px]">
                {dataSource === 'supabase' ? 'Supabase DB' : 'Local / Mock'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px]">
          <div className="px-4 py-3 border-b border-[#D9DDE3] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1A222C]">
              {t.vacanciesTitle}
            </h2>
            <span className="font-mono text-xs text-[#5A6472]">
              {vacancies.length}
            </span>
          </div>
          <ul className="divide-y divide-[#E6E9EE]">
            {vacancies.slice(0, 6).map((vac) => (
              <li key={vac.id || vac.url} className="px-4 py-3 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium text-[#1A222C]">
                    {vac.title}
                  </span>
                  <a
                    href={vac.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#1E3A5F] hover:underline shrink-0"
                  >
                    <span>{vac.source}</span>
                    <IconExternalLink size={13} stroke={1.5} />
                  </a>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#5A6472]">
                  <span>{vac.company}</span>
                  <span className="font-mono whitespace-nowrap">
                    {(vac.skills || []).length} {t.skillsCount}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
