import { useMemo, useState } from 'react';
import { IconArrowRight, IconPlus, IconSearch } from '@tabler/icons-react';
import StatusBadge from '../components/StatusBadge';

export default function SkillAnalysisPage({
  lang = 'ru',
  analysis,
  onOpenAddVacancy,
  onProposeUpdate,
}) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    return analysis.items.filter((item) => {
      if (filter === 'deficit' && item.covered) return false;
      if (filter === 'covered' && !item.covered) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.moduleCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [analysis.items, filter, query]);

  const t =
    lang === 'kk'
      ? {
          title: 'Нарық дағдылары мен ОЖЖ сәйкестігін талдау',
          subtitle:
            'Атырау облысының бос жұмыс орындарында кездесетін негізгі техникалық талаптар.',
          all: 'Барлығы',
          deficit: 'Тек тапшылық',
          covered: 'Қамтылған',
          searchPlaceholder: 'Дағды немесе ПМ коды бойынша іздеу...',
          addBtn: 'Вакансия қосу',
          colSkill: 'Техникалық дағды',
          colDemand: 'Сұраныс жиілігі',
          colModule: 'Мақсатты ПМ',
          colSources: 'Дереккөздер',
          colStatus: 'Мәртебе',
          colAction: 'Әрекет',
          proposeBtn: 'ПМ жаңарту',
          empty: 'Сүзгі шарттары бойынша дағдылар табылмады.',
        }
      : {
          title: 'Анализ навыков рынка и покрытия в РУП',
          subtitle:
            'Частота требований работодателей Атырауской области и их наличие в модулях 07140900.',
          all: 'Все навыки',
          deficit: 'Только дефицит',
          covered: 'Покрыто в программе',
          searchPlaceholder: 'Поиск по навыку или коду модуля...',
          addBtn: 'Добавить вакансию',
          colSkill: 'Технический навык',
          colDemand: 'Частота в вакансиях',
          colModule: 'Целевой модуль',
          colSources: 'Источники',
          colStatus: 'Статус',
          colAction: 'Действие',
          proposeBtn: 'Внести в ПМ',
          empty: 'По заданным фильтрам навыки не найдены.',
        };

  return (
    <div className="space-y-4">
      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#1A222C]">{t.title}</h1>
            <p className="text-sm text-[#5A6472]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAddVacancy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer transition-colors shrink-0"
          >
            <IconPlus size={15} stroke={1.5} />
            <span>{t.addBtn}</span>
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `${t.all} (${analysis.summary.totalSkills})` },
              {
                id: 'deficit',
                label: `${t.deficit} (${analysis.summary.deficitCount})`,
              },
              {
                id: 'covered',
                label: `${t.covered} (${analysis.summary.coveredCount})`,
              },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`px-3 py-1.5 text-xs font-medium border rounded-[2px] cursor-pointer transition-colors ${
                  filter === btn.id
                    ? 'bg-[#1E3A5F] text-[#FFFFFF] border-[#1E3A5F]'
                    : 'bg-[#FFFFFF] text-[#5A6472] border-[#D9DDE3] hover:bg-[#F4F5F7] hover:text-[#1A222C]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <IconSearch
              size={15}
              stroke={1.5}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5A6472]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] text-[#1A222C] placeholder-[#5A6472] focus:outline-none focus:border-[#1E3A5F]"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F4F5F7] border-b border-[#D9DDE3] text-xs font-medium text-[#5A6472]">
                <th className="py-2.5 px-4">{t.colSkill}</th>
                <th className="py-2.5 px-4">{t.colDemand}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colModule}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colSources}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{t.colStatus}</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">
                  {t.colAction}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E9EE]">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 px-4 text-center text-sm text-[#5A6472]"
                  >
                    {t.empty}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.name}
                    className="hover:bg-[#F4F5F7] transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[#1A222C]">
                      {item.name}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5 min-w-[140px]">
                        <div className="w-24 h-1.5 bg-[#E6E9EE] rounded-[2px] overflow-hidden">
                          <div
                            className={`h-full ${
                              item.covered ? 'bg-[#2B6E4E]' : 'bg-[#B44332]'
                            }`}
                            style={{ width: `${Math.min(item.demandPercent, 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-[#5A6472]">
                          {item.count} ({item.demandPercent}%)
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#1E3A5F] whitespace-nowrap">
                      {item.moduleCode}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5A6472] whitespace-nowrap">
                      {item.sources.join(', ')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge
                        status={item.covered ? 'covered' : 'deficit'}
                        lang={lang}
                      />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {!item.covered ? (
                        <button
                          type="button"
                          onClick={() =>
                            onProposeUpdate(item.moduleCode, item.name)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1E3A5F] border border-[#D9DDE3] bg-[#FFFFFF] hover:bg-[#EEF2F7] rounded-[2px] cursor-pointer transition-colors"
                        >
                          <span>{t.proposeBtn}</span>
                          <IconArrowRight size={13} stroke={1.5} />
                        </button>
                      ) : (
                        <span className="font-mono text-xs text-[#5A6472]">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
