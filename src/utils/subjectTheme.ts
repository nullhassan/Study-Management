export type SubjectColor = 'orange' | 'purple' | 'blue' | 'teal' | 'emerald' | 'rose' | 'cyan' | string;

export const getSubjectTheme = (color: SubjectColor = 'orange') => {
  const normalized = (color || 'orange').toLowerCase();

  switch (normalized) {
    case 'purple':
      return {
        strong: 'bg-purple-600',
        soft: 'bg-purple-50',
        text: 'text-purple-600',
        border: 'border-purple-200',
        badge: 'bg-purple-50 text-purple-700 border border-purple-200',
        hoverBorder: 'group-hover:border-purple-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(168,85,247,0.16)]',
        accent: 'bg-purple-500',
        progress: 'bg-purple-500',
        progressGradient: 'from-purple-500 to-purple-600',
      };
    case 'blue':
      return {
        strong: 'bg-blue-600',
        soft: 'bg-blue-50',
        text: 'text-blue-600',
        border: 'border-blue-200',
        badge: 'bg-blue-50 text-blue-700 border border-blue-200',
        hoverBorder: 'group-hover:border-blue-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(59,130,246,0.16)]',
        accent: 'bg-blue-500',
        progress: 'bg-blue-500',
        progressGradient: 'from-blue-500 to-blue-600',
      };
    case 'teal':
      return {
        strong: 'bg-teal-600',
        soft: 'bg-teal-50',
        text: 'text-teal-600',
        border: 'border-teal-200',
        badge: 'bg-teal-50 text-teal-700 border border-teal-200',
        hoverBorder: 'group-hover:border-teal-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(20,184,166,0.16)]',
        accent: 'bg-teal-500',
        progress: 'bg-teal-500',
        progressGradient: 'from-teal-500 to-teal-600',
      };
    case 'emerald':
      return {
        strong: 'bg-emerald-600',
        soft: 'bg-emerald-50',
        text: 'text-emerald-600',
        border: 'border-emerald-200',
        badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        hoverBorder: 'group-hover:border-emerald-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(16,185,129,0.16)]',
        accent: 'bg-emerald-500',
        progress: 'bg-emerald-500',
        progressGradient: 'from-emerald-500 to-emerald-600',
      };
    case 'rose':
      return {
        strong: 'bg-rose-600',
        soft: 'bg-rose-50',
        text: 'text-rose-600',
        border: 'border-rose-200',
        badge: 'bg-rose-50 text-rose-700 border border-rose-200',
        hoverBorder: 'group-hover:border-rose-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(244,63,94,0.16)]',
        accent: 'bg-rose-500',
        progress: 'bg-rose-500',
        progressGradient: 'from-rose-500 to-rose-600',
      };
    case 'cyan':
      return {
        strong: 'bg-cyan-600',
        soft: 'bg-cyan-50',
        text: 'text-cyan-600',
        border: 'border-cyan-200',
        badge: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
        hoverBorder: 'group-hover:border-cyan-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(34,211,238,0.16)]',
        accent: 'bg-cyan-500',
        progress: 'bg-cyan-500',
        progressGradient: 'from-cyan-500 to-cyan-600',
      };
    case 'orange':
    default:
      return {
        strong: 'bg-orange-600',
        soft: 'bg-orange-50',
        text: 'text-orange-600',
        border: 'border-orange-200',
        badge: 'bg-orange-50 text-orange-700 border border-orange-200',
        hoverBorder: 'group-hover:border-orange-300',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(249,115,22,0.16)]',
        accent: 'bg-orange-500',
        progress: 'bg-orange-500',
        progressGradient: 'from-orange-500 to-orange-600',
      };
  }
};
