import React, { forwardRef } from 'react';

interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  wrapperClassName?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onChange, placeholder = "Search...", className = "", wrapperClassName = "", id, ...props }, ref) => {
    return (
      <div className={`relative w-full ${wrapperClassName}`}>
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-icon-meta)] text-[18px] pointer-events-none">
          search
        </span>
        <input
          ref={ref}
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full h-[40px] sm:h-[42px] lg:h-[44px] text-xs sm:text-sm font-semibold pl-10 pr-10 bg-[var(--color-surface-strong)] border border-[var(--color-border)] shadow-[0_2px_16px_rgba(15,23,42,0.035)] rounded-2xl text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 hover:border-[var(--color-border)] transition-all ${className}`}
          {...props}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none flex items-center justify-center bg-slate-200 hover:bg-slate-300 rounded-full w-5 h-5 transition-colors group"
          >
            <span className="material-symbols-outlined text-[14px]">close</span>
          </button>
        )}
      </div>
    );
  }
);
SearchInput.displayName = 'SearchInput';
