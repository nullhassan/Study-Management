import React from 'react';
import Button from './Button';

interface EmptyStateProps {
  icon?: string | React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: React.ReactNode;
  customAction?: React.ReactNode;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  customAction,
}: EmptyStateProps) {
  return (
    <div className="border border-dashed border-slate-200 bg-white rounded-3xl p-8 min-h-[320px] text-center flex flex-col items-center justify-center animate-[fadeIn_0.3s_ease-out] w-full mx-auto">
      {icon && (
        <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mb-4 text-slate-400 shadow-sm shrink-0">
          {typeof icon === 'string' ? (
            <span className="material-symbols-outlined text-[22px]">{icon}</span>
          ) : (
            icon
          )}
        </div>
      )}
      
      <h3 className="text-[15px] sm:text-base font-bold text-slate-900 mb-1.5 tracking-tight leading-snug">
        {title}
      </h3>
      
      <p className="text-slate-500 text-xs sm:text-xs max-w-sm leading-relaxed font-semibold mb-6">
        {description}
      </p>

      {customAction ? (
        customAction
      ) : actionLabel && onAction ? (
        <Button
          variant="primary"
          onClick={onAction}
          icon={actionIcon || <span className="material-symbols-outlined text-[18px]">add</span>}
          className="shadow-sm"
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

