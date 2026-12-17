import { IconAlertTriangle, IconCheck, IconClock } from '@tabler/icons-react';

const STATUS_MAP = {
  covered: {
    ru: 'Покрыто в программе',
    kk: 'Бағдарламада қамтылған',
    classes: 'bg-[#EDF6F1] text-[#2B6E4E] border-[#B7DEC9]',
    Icon: IconCheck,
  },
  deficit: {
    ru: 'Дефицит навыка',
    kk: 'Дағды тапшылығы',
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
  review: {
    ru: 'На рассмотрении',
    kk: 'Қарауда',
    classes: 'bg-[#EEF2F7] text-[#1E3A5F] border-[#C2CFDF]',
    Icon: IconClock,
  },
  approved: {
    ru: 'Утверждено',
    kk: 'Бекітілді',
    classes: 'bg-[#EDF6F1] text-[#2B6E4E] border-[#B7DEC9]',
    Icon: IconCheck,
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
