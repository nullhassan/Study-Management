import React from 'react';

interface StatusPillProps {
  label: string;
  tone?: 'pending' | 'submitted' | 'completed' | 'warning' | 'neutral';
  compact?: boolean;
}

const tones = {
  pending: 'border-orange-200 bg-orange-50 text-orange-600',
  submitted: 'border-blue-200 bg-blue-50 text-blue-600',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  warning: 'border-red-200 bg-red-50 text-red-600',
  neutral: 'border-slate-200 bg-slate-100 text-slate-600',
};

export default function StatusPill({
  label,
  tone = 'neutral',
  compact = false,
}: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-black uppercase tracking-[0.12em] ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[10px] sm:text-[11px]'
      } ${tones[tone]}`}
    >
      {label}
    </span>
  );
}
