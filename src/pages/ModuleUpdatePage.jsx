import { IconClipboardCheck, IconPrinter } from '@tabler/icons-react';

export default function ModuleUpdatePage({
  lang = 'ru',
  analyticsState,
  selectedProposalId,
  onSelectProposalId,
}) {
  const { proposals, modules, skills } = analyticsState;
  const moduleById = new Map(modules.map((m) => [m.id, m]));
  const skillById = new Map(skills.map((s) => [s.id, s]));

  const activeProposal =
    proposals.find((p) => p.id === selectedProposalId) || proposals[0];

  if (!activeProposal) return null;

  const activeModule = moduleById.get(activeProposal.module_id);
  const activeSkill = skillById.get(activeProposal.skill_id);
  const updatedHours =
    (activeModule ? activeModule.hours : 0) + (activeProposal.added_hours || 0);

  const criteriaLines = (activeProposal.evaluation_criteria || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const t =
    lang === 'kk'
      ? {
          proposalLabel: 'Жаңарту ұсынысы:',
          printBtn: 'Басып шығару / Есепті экспорттау',
          specialtyHeader: 'APEC PetroTechnic - ОЖЖ 2024-2025 жаңарту парағы',
          targetSkill: 'Мақсатты дағды:',
          wasTitle: 'ОЖЖ 2024-2025 бағдарламасында болғаны',
          addTitle: 'Қосу ұсынылады',
          baseHours: 'Базалық көлем',
          addedHours: 'Қосымша сағат',
          totalHours: 'Жаңартылған көлем',
          hoursUnit: 'сағ.',
          taskTitle: 'Оқу стендіндегі тексеру тапсырмасы',
          criteriaTitle: 'Бағалау критерийлері',
        }
      : {
          proposalLabel: 'Предложение по обновлению:',
          printBtn: 'Печать / Экспорт отчета',
          specialtyHeader:
            'APEC PetroTechnic - Лист актуализации модуля (РУП 2024-2025)',
          targetSkill: 'Целевой навык:',
          wasTitle: 'Было в РУП 2024-2025',
          addTitle: 'Рекомендуется добавить',
          baseHours: 'Базовый объем',
          addedHours: 'Рекомендуемое добавление',
          totalHours: 'Итоговый объем',
          hoursUnit: 'ч.',
          taskTitle: 'Проверочное задание на учебном стенде',
          criteriaTitle: 'Критерии оценки',
        };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="proposal-switcher"
            className="text-xs text-[#5A6472] whitespace-nowrap"
          >
            {t.proposalLabel}
          </label>
          <select
            id="proposal-switcher"
            value={activeProposal.id}
            onChange={(e) => onSelectProposalId(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] text-[#1A222C] focus:outline-none focus:border-[#1E3A5F]"
          >
            {proposals.map((p) => {
              const m = moduleById.get(p.module_id);
              const s = skillById.get(p.skill_id);
              return (
                <option key={p.id} value={p.id}>
                  {m ? m.code : ''} - {s ? s.canonical_name : ''}
                </option>
              );
            })}
          </select>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer self-start sm:self-auto"
        >
          <IconPrinter size={15} stroke={1.5} />
          <span>{t.printBtn}</span>
        </button>
      </div>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden">
        <div className="p-6 space-y-2.5">
          <p className="text-xs text-[#5A6472]">{t.specialtyHeader}</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-[#1E3A5F] bg-[#F4F5F7] border border-[#D9DDE3] px-2.5 py-0.5 rounded-[2px]">
              {activeModule ? activeModule.code : '-'}
            </span>
            <h1 className="text-lg font-semibold text-[#1A222C]">
              {activeModule ? activeModule.name : '-'}
            </h1>
          </div>
          {activeSkill && (
            <p className="text-xs text-[#5A6472]">
              {t.targetSkill}{' '}
              <span className="font-medium text-[#1A222C]">
                {activeSkill.canonical_name}
              </span>
            </p>
          )}
        </div>

        <div className="border-t border-[#D9DDE3] bg-[#F4F5F7] grid grid-cols-3 divide-x divide-[#D9DDE3]">
          <div className="px-5 py-3 flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#5A6472]">{t.baseHours}</span>
            <span className="font-mono text-sm font-semibold text-[#1A222C]">
              {activeModule ? activeModule.hours : 0} {t.hoursUnit}
            </span>
          </div>
          <div className="px-5 py-3 flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#5A6472]">{t.addedHours}</span>
            <span className="font-mono text-sm font-semibold text-[#2B6E4E]">
              +{activeProposal.added_hours} {t.hoursUnit}
            </span>
          </div>
          <div className="px-5 py-3 flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#5A6472]">{t.totalHours}</span>
            <span className="font-mono text-sm font-semibold text-[#1E3A5F]">
              {updatedHours} {t.hoursUnit}
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-[#5A6472] uppercase tracking-wide">
              {t.wasTitle}
            </h2>
            <p className="text-sm text-[#1A222C] leading-relaxed">
              {activeProposal.current_state}
            </p>
          </div>
          <div className="pt-3 border-t border-[#E6E9EE] flex items-center justify-between text-xs">
            <span className="text-[#5A6472]">{t.baseHours}</span>
            <span className="font-mono font-semibold text-[#1A222C]">
              {activeModule ? activeModule.hours : 0} {t.hoursUnit}
            </span>
          </div>
        </section>

        <section className="bg-[#FFFFFF] border border-[#1E3A5F] rounded-[2px] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wide">
              {t.addTitle}
            </h2>
            <p className="text-sm text-[#1A222C] leading-relaxed">
              {activeProposal.proposed_addition}
            </p>
          </div>
          <div className="pt-3 border-t border-[#E6E9EE] flex items-center justify-between text-xs">
            <span className="text-[#5A6472]">{t.addedHours}</span>
            <span className="font-mono font-semibold text-[#2B6E4E]">
              +{activeProposal.added_hours} {t.hoursUnit}
            </span>
          </div>
        </section>
      </div>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E6E9EE] pb-3">
          <IconClipboardCheck
            size={18}
            stroke={1.5}
            className="text-[#1E3A5F]"
          />
          <h2 className="text-base font-semibold text-[#1A222C]">
            {t.taskTitle}
          </h2>
        </div>

        <p className="text-sm text-[#1A222C] leading-relaxed bg-[#F4F5F7] border border-[#D9DDE3] rounded-[2px] p-4">
          {activeProposal.assessment_task}
        </p>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5A6472]">
            {t.criteriaTitle}
          </h3>
          <ul className="divide-y divide-[#E6E9EE] border border-[#D9DDE3] rounded-[2px]">
            {criteriaLines.map((line, idx) => (
              <li key={idx} className="px-4 py-2.5 text-sm text-[#1A222C]">
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
