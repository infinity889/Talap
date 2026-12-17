import { useEffect, useState } from 'react';
import { IconCheck, IconPlus } from '@tabler/icons-react';
import StatusBadge from '../components/StatusBadge';

export default function ModuleUpdatePage({
  lang = 'ru',
  modules,
  proposals,
  analysis,
  selectedModuleCode,
  prefilledSkill,
  onSelectModuleCode,
  onAddProposal,
}) {
  const activeModule =
    modules.find((m) => m.code === selectedModuleCode) || modules[0];

  const deficitSkills = analysis.items.filter((i) => !i.covered);

  const [skillName, setSkillName] = useState(
    prefilledSkill || (deficitSkills[0] ? deficitSkills[0].name : '')
  );
  const [hours, setHours] = useState(16);
  const [proposalText, setProposalText] = useState('');

  useEffect(() => {
    if (prefilledSkill) {
      setSkillName(prefilledSkill);
    }
  }, [prefilledSkill]);

  const moduleProposals = proposals.filter(
    (p) => p.moduleCode === activeModule?.code
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activeModule || !skillName.trim() || !proposalText.trim()) return;
    onAddProposal({
      moduleCode: activeModule.code,
      skillName: skillName.trim(),
      recommendedHours: Number(hours) || 12,
      proposalText: proposalText.trim(),
    });
    setProposalText('');
  };

  const t =
    lang === 'kk'
      ? {
          sidebarTitle: 'ОЖЖ 2024-2025 модульдері',
          hoursUnit: 'сағ.',
          coveredTitle: 'Модульдегі қолданыстағы дағдылар',
          proposalsTitle: 'Модульді жаңарту бойынша ұсыныстар',
          noProposals: 'Осы модуль бойынша әзірге ұсыныстар жоқ.',
          formTitle: 'Оқу модуліне өзгеріс енгізу',
          skillLabel: 'Енгізілетін дағды (нарық сұранысы)',
          hoursLabel: 'Ұсынылатын сағат саны',
          textLabel: 'Модуль мазмұнын жаңарту сипаттамасы',
          textPlaceholder:
            'Зертханалық жұмыс немесе практикалық тақырып сипаттамасын жазыңыз...',
          submitBtn: 'Ұсынысты тіркеу',
        }
      : {
          sidebarTitle: 'Модули РУП 2024-2025',
          hoursUnit: 'ч.',
          coveredTitle: 'Текущие закрепленные навыки в модуле',
          proposalsTitle: 'Предложения по обновлению модуля',
          noProposals: 'Для выбранного модуля предложения еще не сформированы.',
          formTitle: 'Сформировать предложение по обновлению модуля',
          skillLabel: 'Дефицитный навык из анализа вакансий',
          hoursLabel: 'Дополнительный объем (часы)',
          textLabel: 'Содержание изменения в рабочей программе',
          textPlaceholder:
            'Укажите тему лабораторного практикума, стенд или практическое задание...',
          submitBtn: 'Зафиксировать предложение',
        };

  if (!activeModule) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D9DDE3] bg-[#F4F5F7]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[#5A6472]">
            {t.sidebarTitle}
          </h2>
        </div>
        <ul className="divide-y divide-[#E6E9EE]">
          {modules.map((mod) => {
            const isSelected = mod.code === activeModule.code;
            return (
              <li key={mod.code}>
                <button
                  type="button"
                  onClick={() => onSelectModuleCode(mod.code)}
                  className={`w-full text-left px-4 py-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#EEF2F7] text-[#1E3A5F]'
                      : 'bg-[#FFFFFF] text-[#1A222C] hover:bg-[#F4F5F7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-semibold text-[#1E3A5F]">
                      {mod.code}
                    </span>
                    <StatusBadge status={mod.status} lang={lang} />
                  </div>
                  <p className="text-xs leading-snug font-medium">
                    {lang === 'kk' ? mod.titleKk : mod.titleRu}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <div className="lg:col-span-8 space-y-4">
        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-[#1E3A5F]">
                  {activeModule.code}
                </span>
                <span className="font-mono text-xs text-[#5A6472] bg-[#F4F5F7] border border-[#D9DDE3] px-2 py-0.5 rounded-[2px]">
                  {activeModule.hoursTotal} {t.hoursUnit}
                </span>
              </div>
              <h1 className="text-base font-semibold text-[#1A222C]">
                {lang === 'kk' ? activeModule.titleKk : activeModule.titleRu}
              </h1>
            </div>
            <StatusBadge status={activeModule.status} lang={lang} />
          </div>

          <div className="pt-2 border-t border-[#E6E9EE] space-y-2">
            <h3 className="text-xs font-medium text-[#5A6472]">
              {t.coveredTitle}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {activeModule.coveredSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[#F4F5F7] border border-[#D9DDE3] text-[#1A222C] rounded-[2px]"
                >
                  <IconCheck
                    size={13}
                    stroke={1.5}
                    className="text-[#2B6E4E]"
                  />
                  <span>{skill}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px]">
          <div className="px-5 py-3.5 border-b border-[#D9DDE3] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1A222C]">
              {t.proposalsTitle}
            </h2>
            <span className="font-mono text-xs text-[#5A6472]">
              {moduleProposals.length}
            </span>
          </div>
          {moduleProposals.length === 0 ? (
            <p className="p-5 text-sm text-[#5A6472]">{t.noProposals}</p>
          ) : (
            <ul className="divide-y divide-[#E6E9EE]">
              {moduleProposals.map((item) => (
                <li key={item.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1A222C]">
                        {item.skillName}
                      </span>
                      <span className="font-mono text-xs text-[#5A6472] bg-[#F4F5F7] border border-[#D9DDE3] px-2 py-0.5 rounded-[2px]">
                        +{item.recommendedHours} {t.hoursUnit}
                      </span>
                    </div>
                    <StatusBadge status={item.status} lang={lang} />
                  </div>
                  <p className="text-sm text-[#5A6472] leading-relaxed">
                    {item.proposalText}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5">
          <h2 className="text-sm font-semibold text-[#1A222C] mb-4">
            {t.formTitle}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-[#5A6472]">
                  {t.skillLabel}
                </label>
                <input
                  type="text"
                  list="deficit-skills-options"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  required
                  className="w-full px-3 py-1.5 text-sm bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] text-[#1A222C] focus:outline-none focus:border-[#1E3A5F]"
                />
                <datalist id="deficit-skills-options">
                  {deficitSkills.map((s) => (
                    <option key={s.name} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#5A6472]">
                  {t.hoursLabel}
                </label>
                <input
                  type="number"
                  min={2}
                  max={120}
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="w-full px-3 py-1.5 font-mono text-sm bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] text-[#1A222C] focus:outline-none focus:border-[#1E3A5F]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#5A6472]">
                {t.textLabel}
              </label>
              <textarea
                rows={3}
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                placeholder={t.textPlaceholder}
                required
                className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] text-[#1A222C] placeholder-[#5A6472] focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer transition-colors"
              >
                <IconPlus size={15} stroke={1.5} />
                <span>{t.submitBtn}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
