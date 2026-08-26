import React from 'react';

interface PinButtonProps {
  isPinned: boolean;
  onToggle: (e: React.MouseEvent) => void;
}

export default function PinButton({ isPinned, onToggle }: PinButtonProps) {
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle(e);
      }}
      className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-[200ms] ease-out z-20 group outline-none
        ${isPinned 
          ? 'bg-gradient-to-tr from-orange-50 to-orange-100 border border-orange-200/60 shadow-[0_2px_8px_rgba(255,107,0,0.15)]' 
          : 'bg-transparent border border-transparent hover:bg-slate-50'
        }
        hover:scale-[1.08]
      `}
      title={isPinned ? 'Unpin' : 'Pin'}
    >
      <span 
        className={`material-symbols-outlined text-[18px] transition-all duration-[200ms] ease-out ${
          isPinned
            ? 'bg-gradient-to-br from-orange-600 to-red-500 bg-clip-text text-transparent rotate-12 drop-shadow-[0_1px_2px_rgba(255,107,0,0.3)]'
            : 'text-slate-400 group-hover:text-orange-500 group-hover:rotate-12'
        }`}
        style={{ fontVariationSettings: isPinned ? "'FILL' 1" : "'FILL' 0" }}
      >
        push_pin
      </span>
      {isPinned && (
        <div className="absolute inset-0 rounded-full bg-orange-400/20 animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite] opacity-30 pointer-events-none"></div>
      )}
    </button>
  );
}
