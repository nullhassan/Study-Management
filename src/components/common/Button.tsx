import React from 'react';
import { THEME } from '../../utils/theme';

interface ButtonProps extends React.ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  // Base classes for consistent visual design
  const baseClass = 'inline-flex items-center justify-center font-sans font-medium tracking-tight whitespace-nowrap active:scale-95 disabled:scale-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none';
  
  // Custom sizing conforming to apple grade
  const sizeClasses = {
    sm: 'px-3 py-1.5 rounded-[9px] text-xs',
    md: 'px-4 py-2 rounded-[11px] text-[13.5px]',
    lg: 'px-5 py-2.5 rounded-[13px] text-[15px]',
  };

  // Color & Hover Variations mapped back to Centralized Styles
  const variantClasses = {
    primary: 'apple-btn-ultimate btn-white-text',
    secondary: 'apple-btn-secondary',
    ghost: 'apple-btn-ghost',
    danger: 'apple-btn-danger btn-white-text',
    warning: 'apple-btn-warning btn-white-text',
  };

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      disabled={disabled || loading}
      className={`${baseClass} ${sizeClasses[size]} ${variantClasses[variant]} ${widthClass} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-1.5">
          <svg className="animate-spin h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Loading...</span>
        </span>
      ) : (
        <span className="flex items-center justify-center gap-1.5">
          {icon && iconPosition === 'left' && <span className="inline-flex shrink-0">{icon}</span>}
          <span>{children}</span>
          {icon && iconPosition === 'right' && <span className="inline-flex shrink-0">{icon}</span>}
        </span>
      )}
    </button>
  );
}
