import { IconFileText, IconX } from '@tabler/icons-react';
import { LEGAL_CONTENT } from '../data/mockData';

export default function LegalModal({ isOpen, docType, lang = 'ru', onClose }) {
  if (!isOpen || !docType) return null;

  const docSet = LEGAL_CONTENT[docType] || LEGAL_CONTENT.privacy;
  const content = docSet[lang] || docSet.ru;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A222C]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FFFFFF] border border-[#D9DDE3] rounded-[4px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D9DDE3] bg-[#F4F5F7]">
          <div className="flex items-center gap-2 text-[#1E3A5F]">
            <IconFileText size={18} stroke={1.5} />
            <h2 id="legal-modal-title" className="text-base font-semibold">
              {content.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-1 text-[#5A6472] hover:text-[#1A222C] hover:bg-[#E6E9EE] rounded-[2px] cursor-pointer transition-colors"
          >
            <IconX size={18} stroke={1.5} />
          </button>
        </div>
        <div className="p-5 space-y-3.5 text-sm leading-relaxed text-[#1A222C]">
          <p className="font-mono text-xs text-[#5A6472]">{content.updated}</p>
          {content.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
        <div className="flex justify-end px-5 py-3 border-t border-[#D9DDE3] bg-[#F4F5F7]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-sm font-medium bg-[#1E3A5F] text-[#FFFFFF] hover:bg-[#162C49] rounded-[2px] cursor-pointer transition-colors"
          >
            {lang === 'kk' ? 'Жабу' : 'Закрыть'}
          </button>
        </div>
      </div>
    </div>
  );
}
