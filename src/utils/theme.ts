/**
 * Design Tokens & Theme Configuration
 * Centered design system variables for StudyHub Academic Dashboard
 */

export const THEME = {
  colors: {
    primary: '#ff5100',
    primaryHover: '#ff7820',
    primaryGradient: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)',
    background: '#F8FAFC',
    card: '#FFFFFF',
    textMain: '#0F172A',
    textSecondary: '#64748B',
    border: '#E2E8F0',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
  },
  borderRadius: {
    card: 'rounded-[24px]',
    inner: 'rounded-2xl',
    button: 'rounded-xl',
    chip: 'rounded-full',
  },
  shadows: {
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    orange: 'shadow-md shadow-orange-500/10 hover:shadow-orange-500/20',
  },
  transitions: {
    default: 'transition-all duration-200 ease-in-out',
    hoverLift: 'hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200',
    scaleTap: 'active:scale-95 transition-all duration-150',
  },
  focusRing: 'focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/15 focus:border-[#FF6B00]',
};

// Central classes that can be reuse throughout the files
export const CARD_CLASS = `bg-white border border-[#E2E8F0] ${THEME.borderRadius.card} shadow-sm ${THEME.transitions.default}`;
export const HOVER_CARD_CLASS = `${CARD_CLASS} hover:shadow-md hover:border-slate-300`;
export const INPUT_CLASS = `w-full bg-slate-50 border border-[#E2E8F0] ${THEME.borderRadius.button} px-4 py-2.5 text-sm text-[#0F172A] placeholder-slate-400 ${THEME.transitions.default} ${THEME.focusRing}`;
export const BUTTON_ANIMATION = `${THEME.transitions.default} active:scale-95 hover:-translate-y-0.5`;
