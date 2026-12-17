import { UI_LABELS } from '../data/mockData';

export default function Footer({ lang = 'ru', onOpenLegal }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ru;

  return (
    <footer className="bg-[#FFFFFF] border-t border-[#D9DDE3] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5A6472]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#1E3A5F]">Talap</span>
          <span>-</span>
          <span>APEC PetroTechnic</span>
          <span>|</span>
          <span className="font-mono">РУП 2024-2025</span>
          <span>|</span>
          <span>{labels.regionBadge}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="text-[#5A6472] hover:text-[#1E3A5F] hover:underline cursor-pointer transition-colors"
          >
            {labels.privacyLink}
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="text-[#5A6472] hover:text-[#1E3A5F] hover:underline cursor-pointer transition-colors"
          >
            {labels.termsLink}
          </button>
        </div>
      </div>
    </footer>
  );
}
