import React from 'react';
import Portal from './Portal';
import Button from './Button';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  itemType?: string;
}

export default function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  itemType = 'item'
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
        <div 
          className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl w-full max-w-sm p-6 shadow-2xl flex flex-col items-center text-center animate-[scaleIn_0.2s_ease-out]"
          onClick={e => e.stopPropagation()}
        >
          <div className="w-16 h-16 rounded-full bg-red-50 border-4 border-red-100 flex items-center justify-center text-red-500 mb-4 shadow-sm">
            <span className="material-symbols-outlined text-3xl">warning</span>
          </div>
          
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-none mb-2">
            {title}
          </h3>
          
          <p className="text-sm font-semibold text-slate-500 leading-relaxed mb-8">
            {message}
          </p>
          
          <div className="flex items-center gap-3 w-full">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1 border-slate-200 hover:bg-slate-50 text-slate-700 font-bold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={onConfirm}
              className="flex-1 bg-red-500 hover:bg-red-600 border-red-500 text-white font-black shadow-sm shadow-red-500/20"
            >
              Delete {itemType}
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
