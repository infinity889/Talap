import {
  IconBook,
  IconCpu,
  IconMapPin,
  IconPlus,
} from '@tabler/icons-react';
import { UI_LABELS } from '../data/mockData';

export default function Header({
  activePage,
  onNavigate,
  lang,
  onToggleLang,
  onOpenMethodology,
  onOpenAddVacancy,
}) {
  const labels = UI_LABELS[lang] || UI_LABELS.ru;

  const navItems = [
    { id: 'home', label: labels.navHome },
    { id: 'analysis', label: labels.navAnalysis },
    { id: 'modules', label: labels.navModules },
  ];

  return (
    <header className="w-full">
      <div className="bg-[#1E3A5F] text-[#FFFFFF] border-b border-[#162C49]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 text-left hover:opacity-90 cursor-pointer"
            >
              <span className="inline-flex items-center justify-center w-7 h-7 bg-[#162C49] border border-[#355680] rounded-[2px]">
                <IconCpu size={18} stroke={1.5} />
              </span>
              <span className="text-lg font-semibold tracking-tight">Talap</span>
            </button>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#162C49] border border-[#355680] text-[#E6ECF5] rounded-[2px]">
              <IconMapPin size={14} stroke={1.5} />
              <span>{labels.regionBadge}</span>
            </span>

            <button
              type="button"
              onClick={onOpenMethodology}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#E6ECF5] border border-transparent hover:bg-[#274B78] hover:border-[#355680] rounded-[2px] cursor-pointer transition-colors"
            >
              <IconBook size={15} stroke={1.5} />
              <span>{labels.methodologyBtn}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className="inline-flex items-center border border-[#355680] bg-[#162C49] rounded-[2px] p-0.5 text-xs font-medium"
              role="group"
              aria-label="Переключатель языка"
            >
              <button
                type="button"
                onClick={() => onToggleLang('ru')}
                className={`px-2 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                  lang === 'ru'
                    ? 'bg-[#FFFFFF] text-[#1E3A5F]'
                    : 'text-[#C8D4E3] hover:text-[#FFFFFF]'
                }`}
              >
                РУС
              </button>
              <span className="px-0.5 text-[#5D7A9E]">/</span>
              <button
                type="button"
                onClick={() => onToggleLang('kk')}
                className={`px-2 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                  lang === 'kk'
                    ? 'bg-[#FFFFFF] text-[#1E3A5F]'
                    : 'text-[#C8D4E3] hover:text-[#FFFFFF]'
                }`}
              >
                ҚАЗ
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenAddVacancy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#1E3A5F] hover:bg-[#E8EEF5] rounded-[2px] cursor-pointer transition-colors"
            >
              <IconPlus size={15} stroke={1.5} />
              <span>{labels.addVacancyBtn}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border-b border-[#D9DDE3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Разделы">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                    isActive
                      ? 'border-[#1E3A5F] text-[#1E3A5F]'
                      : 'border-transparent text-[#5A6472] hover:text-[#1A222C] hover:border-[#D9DDE3]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3 py-2 text-xs text-[#5A6472]">
            <span>{labels.specialtyLabel}</span>
            <span className="font-mono text-[#1E3A5F] bg-[#F4F5F7] border border-[#D9DDE3] px-2 py-0.5 rounded-[2px]">
              {labels.rupLabel}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
