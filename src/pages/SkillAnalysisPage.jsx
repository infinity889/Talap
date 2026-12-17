import {
  IconArrowLeft,
  IconArrowRight,
  IconBriefcase,
  IconExternalLink,
  IconMessageReport,
} from '@tabler/icons-react';
import StatusBadge from '../components/StatusBadge';

export default function SkillAnalysisPage({
  lang = 'ru',
  analyticsState,
  selectedSkillId,
  onSelectSkillId,
  onBackHome,
  onOpenModuleProposal,
}) {
  const { skills } = analyticsState;
  const activeSkill =
    skills.find((s) => s.id === selectedSkillId) || skills[0];

  if (!activeSkill) return null;

  const t =
    lang === 'kk'
      ? {
          back: 'Шолуға оралу',
          selectLabel: 'Таңдалған дағды:',
          synonymsLabel: 'Синонимдер:',
          summaryPrefix: 'Кездеседі:',
          employersUnit: 'бірегей жұмыс берушіде',
          duplicatesUnit: 'дубль алынып тасталды',
          toProposalBtn: 'Модульді жаңартуды қарау',
          vacanciesColTitle: 'Вакансия үзінділері',
          reviewsColTitle: 'Тәжірибе тәлімгерлерінің пікірлері',
          demoBadge: 'Демо-мысал',
          noVacancies: 'Осы дағды бойынша сақталған вакансия үзінділері жоқ.',
          noReviews: 'Осы дағды бойынша тәлімгерлер пікірлері әлі қосылмаған.',
        }
      : {
          back: 'Вернуться к обзору',
          selectLabel: 'Разбираемый навык:',
          synonymsLabel: 'Синонимы:',
          summaryPrefix: 'Встречается у',
          employersUnit: 'уникальных работодателей',
          duplicatesUnit: 'исключено дублей:',
          toProposalBtn: 'Посмотреть обновление модуля',
          vacanciesColTitle: 'Фрагменты вакансий',
          reviewsColTitle: 'Отзывы наставников практики',
          demoBadge: 'Демо-пример',
          noVacancies: 'По данному навыку нет привязанных фрагментов вакансий.',
          noReviews: 'По данному навыку отзывы наставников еще не добавлены.',
        };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6472] hover:text-[#1E3A5F] cursor-pointer transition-colors"
        >
          <IconArrowLeft size={15} stroke={1.5} />
          <span>{t.back}</span>
        </button>

        <div className="flex items-center gap-2">
          <label
            htmlFor="skill-switcher"
            className="text-xs text-[#5A6472] whitespace-nowrap"
          >
            {t.selectLabel}
          </label>
          <select
            id="skill-switcher"
            value={activeSkill.id}
            onChange={(e) => onSelectSkillId(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] text-[#1A222C] focus:outline-none focus:border-[#1E3A5F]"
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.canonical_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-semibold text-[#1A222C]">
                {activeSkill.canonical_name}
              </h1>
              <StatusBadge status={activeSkill.coverage_status} lang={lang} />
            </div>

            <p className="text-sm text-[#5A6472]">
              {t.summaryPrefix}{' '}
              <span className="font-mono font-semibold text-[#1E3A5F]">
                {activeSkill.uniqueEmployersCount}
              </span>{' '}
              {t.employersUnit} -{' '}
              {lang === 'kk' ? (
                <>
                  <span className="font-mono font-semibold text-[#1A222C]">
                    {activeSkill.excludedDuplicatesCount}
                  </span>{' '}
                  {t.duplicatesUnit}
                </>
              ) : (
                <>
                  исключено{' '}
                  <span className="font-mono font-semibold text-[#1A222C]">
                    {activeSkill.excludedDuplicatesCount}
                  </span>{' '}
                  дублей
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenModuleProposal(
                activeSkill.covered_module_id,
                activeSkill.id
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer transition-colors shrink-0"
          >
            <span>{t.toProposalBtn}</span>
            <IconArrowRight size={15} stroke={1.5} />
          </button>
        </div>

        <div className="pt-2 border-t border-[#E6E9EE] flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-[#5A6472] mr-1">{t.synonymsLabel}</span>
          {(activeSkill.synonyms_list || []).map((syn) => (
            <span
              key={syn}
              className="px-2 py-0.5 text-xs bg-[#F4F5F7] border border-[#D9DDE3] text-[#1A222C] rounded-[2px]"
            >
              {syn}
            </span>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px]">
          <div className="px-4 py-3 border-b border-[#D9DDE3] bg-[#F4F5F7] flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A222C]">
              <IconBriefcase size={16} stroke={1.5} className="text-[#1E3A5F]" />
              <h2>{t.vacanciesColTitle}</h2>
            </div>
            <span className="font-mono text-xs text-[#5A6472]">
              {activeSkill.vacancyEvidence.length}
            </span>
          </div>

          {activeSkill.vacancyEvidence.length === 0 ? (
            <p className="p-4 text-sm text-[#5A6472]">{t.noVacancies}</p>
          ) : (
            <ul className="divide-y divide-[#E6E9EE]">
              {activeSkill.vacancyEvidence.map((item) => (
                <li key={item.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1A222C]">
                      {item.companyName}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-[#1E3A5F] hover:underline"
                    >
                      <span>{item.source}</span>
                      <IconExternalLink size={13} stroke={1.5} />
                    </a>
                  </div>
                  {item.title && (
                    <p className="text-xs text-[#5A6472]">{item.title}</p>
                  )}
                  <blockquote className="text-sm text-[#1A222C] bg-[#F4F5F7] border border-[#D9DDE3] rounded-[2px] p-3 leading-relaxed">
                    "{item.excerpt}"
                  </blockquote>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px]">
          <div className="px-4 py-3 border-b border-[#D9DDE3] bg-[#F4F5F7] flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A222C]">
              <IconMessageReport
                size={16}
                stroke={1.5}
                className="text-[#1E3A5F]"
              />
              <h2>{t.reviewsColTitle}</h2>
            </div>
            <span className="font-mono text-xs text-[#5A6472]">
              {activeSkill.mentorEvidence.length}
            </span>
          </div>

          {activeSkill.mentorEvidence.length === 0 ? (
            <p className="p-4 text-sm text-[#5A6472]">{t.noReviews}</p>
          ) : (
            <ul className="divide-y divide-[#E6E9EE]">
              {activeSkill.mentorEvidence.map((item) => (
                <li key={item.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#1A222C]">
                        {item.companyName}
                      </p>
                      <p className="text-xs text-[#5A6472]">
                        {item.studentRole}
                      </p>
                    </div>
                    {item.isDemo && (
                      <span className="px-2 py-0.5 text-[11px] font-medium bg-[#F4F5F7] border border-[#D9DDE3] text-[#5A6472] rounded-[2px]">
                        {t.demoBadge}
                      </span>
                    )}
                  </div>
                  <blockquote className="text-sm text-[#1A222C] bg-[#F4F5F7] border border-[#D9DDE3] rounded-[2px] p-3 leading-relaxed">
                    "{item.excerpt}"
                  </blockquote>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
