import React from 'react';

export default function CardActions({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`flex items-center justify-end gap-1 sm:gap-2 shrink-0 ${className}`}>
      {children}
    </div>
  );
}
