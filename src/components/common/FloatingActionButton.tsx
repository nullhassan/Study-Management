import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

interface FloatingActionButtonProps {
  activeTab: string;
}

export default function FloatingActionButton({ activeTab }: FloatingActionButtonProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  // Map each tab to its tooltip and event
  const fabConfig: Record<string, { tooltip: string; event: string }> = {
    notes: { tooltip: 'Add Note', event: 'fab-add-note' },
    assignments: { tooltip: 'Add Assignment', event: 'fab-add-assignment' },
    quizzes: { tooltip: 'Add Quiz', event: 'fab-add-quiz' },
    tasks: { tooltip: 'Add Task', event: 'fab-add-task' },
  };

  const activeConfig = fabConfig[activeTab];

  // Detect Modals to hide FAB
  useEffect(() => {
    const checkModals = () => {
      // Look for typical modal/dialog overlays in this application
      const hasModal = !!document.querySelector('.fixed.inset-0.z-50, .fixed.inset-0.z-\\[60\\]');
      setIsVisible(!hasModal);
    };

    checkModals();
    const observer = new MutationObserver(checkModals);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // Detect Virtual Keyboard on Mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.visualViewport) {
        // If the visual viewport is significantly smaller than the window, keyboard is likely open
        const isKeyboard = window.visualViewport.height < window.innerHeight - 150;
        setIsKeyboardOpen(isKeyboard);
      }
    };

    window.visualViewport?.addEventListener('resize', handleResize);
    return () => window.visualViewport?.removeEventListener('resize', handleResize);
  }, []);

  if (!activeConfig || !isVisible || isKeyboardOpen) {
    return null;
  }

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent(activeConfig.event));
  };

  return (
    <div className="fixed bottom-4 right-4 md:bottom-5 md:right-5 lg:bottom-6 lg:right-6 z-[35] flex items-center justify-end gap-3 pointer-events-none">
      {/* Tooltip */}
      <div className="hidden lg:flex opacity-0 transition-opacity duration-[180ms] bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg pointer-events-none whitespace-nowrap group-hover:opacity-100 peer-hover:opacity-100">
        + {activeConfig.tooltip}
      </div>

      <button
        id={`fab-${activeTab}`}
        onClick={handleClick}
        aria-label={`+ ${activeConfig.tooltip}`}
        className="
          peer
          pointer-events-auto
          flex items-center justify-center
          w-12 h-12 md:w-[52px] md:h-[52px] lg:w-14 lg:h-14
          rounded-full text-white
          shadow-[0_4px_14px_rgba(255,107,0,0.3)]
          hover:shadow-[0_8px_24px_rgba(255,107,0,0.4)]
          active:scale-[0.97]
          hover:-translate-y-[2px]
          focus:outline-none focus:ring-4 ring-orange-500/30
          transition-all duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]
          cursor-pointer
          group
        "
        style={{
          background: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)'
        }}
      >
        <Plus className="w-5 h-5 md:w-[22px] md:h-[22px] lg:w-6 lg:h-6 text-white stroke-[2.5]" />
      </button>
    </div>
  );
}
