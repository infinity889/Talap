import { IconAlertTriangle, IconCheck, IconClock } from '@tabler/icons-react';

const STATUS_MAP = {
  covered: {
    ru: 'Покрыто',
    kk: 'Қамтылған',
    classes: 'bg-[#EDF6F1] text-[#2B6E4E] border-[#B7DEC9]',
    Icon: IconCheck,
  },
  partial: {
    ru: 'Частично',
    kk: 'Ішінара',
    classes: 'bg-[#FEF7EC] text-[#8A5300] border-[#E5C799]',
    Icon: IconClock,
  },
  missing: {
    ru: 'Дефицит',
    kk: 'Тапшылық',
    classes: 'bg-[#FDF2F0] text-[#B44332] border-[#E9B9B2]',
    Icon: IconAlertTriangle,
  },
  deficit: {
    ru: 'Дефицит',
    kk: 'Тапшылық',
    classes: 'bg-[#FDF2F0] text-[#B44332] border-[#E9B9B2]',
    Icon: IconAlertTriangle,
  },
  update_required: {
    ru: 'Требует обновления',
    kk: 'Жаңартуды қажет етеді',
    classes: 'bg-[#FDF2F0] text-[#B44332] border-[#E9B9B2]',
    Icon: IconAlertTriangle,
  },
  draft: {
    ru: 'Черновик',
    kk: 'Жоба',
    classes: 'bg-[#F4F5F7] text-[#5A6472] border-[#D9DDE3]',
    Icon: IconClock,
  },
};

export default function StatusBadge({ status, lang = 'ru', label }) {
  const config = STATUS_MAP[status] || STATUS_MAP.draft;
  const Icon = config.Icon;
  const text = label || (lang === 'kk' ? config.kk : config.ru);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium border rounded-[2px] whitespace-nowrap ${config.classes}`}
    >
      <Icon size={14} stroke={1.5} />
      <span>{text}</span>
    </span>
  );
}
