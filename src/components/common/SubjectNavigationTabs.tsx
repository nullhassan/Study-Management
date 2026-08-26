import React, { useRef, useEffect } from "react";

export interface TabItem {
  id: string;
  label: string;
  icon: string;
  count?: number;
}

interface SubjectNavigationTabsProps {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
}

export default function SubjectNavigationTabs({
  tabs,
  activeTab,
  onTabChange,
}: SubjectNavigationTabsProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const activeElement = container.querySelector(
      `[data-tab-id="${activeTab}"]`,
    ) as HTMLElement;

    if (activeElement) {
      const containerRect = container.getBoundingClientRect();
      const elementRect = activeElement.getBoundingClientRect();

      const isVisible =
        elementRect.left >= containerRect.left &&
        elementRect.right <= containerRect.right;

      if (!isVisible) {
        container.scrollTo({
          left:
            activeElement.offsetLeft -
            container.offsetLeft -
            containerRect.width / 2 +
            elementRect.width / 2,
          behavior: "smooth",
        });
      }
    }
  }, [activeTab]);

  return (
    <div
      ref={scrollContainerRef}
      className="w-full overflow-x-auto pb-2 -mb-2 no-scrollbar scroll-smooth"
    >
      <div className="flex items-center gap-2 min-w-max px-1 pt-1 pb-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              data-tab-id={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                group flex items-center gap-2 px-4 py-2.5 rounded-full text-[12.5px] sm:text-[13px] font-bold tracking-[0.02em] whitespace-nowrap transition-all duration-200 ease-out border shadow-sm min-h-[38px]
                ${
                  isActive
                    ? "text-white border-transparent"
                    : "bg-white border-[var(--color-border-subtle)] text-[var(--color-text-meta)] hover:bg-orange-50 hover:border-orange-200 hover:text-orange-600 hover:-translate-y-0.5"
                }
              `}
              style={
                isActive
                  ? {
                      background:
                        "linear-gradient(180deg, #ff7820 0%, #ff5100 100%)",
                      boxShadow: "0 4px 14px 0 rgba(255, 81, 0, 0.25)",
                    }
                  : undefined
              }
            >
              <span
                className={`material-symbols-outlined text-[18px] transition-colors duration-200 ease-out ${
                  isActive
                    ? "text-white"
                    : "text-slate-400 group-hover:text-orange-500"
                }`}
              >
                {tab.icon}
              </span>
              {tab.label}

              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`
                    ml-0.5 min-w-[20px] h-5 flex items-center justify-center rounded-full text-[11px] sm:text-xs font-black transition-colors shrink-0
                    ${
                      isActive
                        ? "bg-orange-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-500 group-hover:bg-orange-100 group-hover:text-orange-600"
                    }
                  `}
                  style={isActive ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
