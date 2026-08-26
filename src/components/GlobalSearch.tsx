import React, { useState, useEffect, useRef } from 'react';
import NotificationBell from './NotificationBell';
import Fuse from 'fuse.js';
import { SearchInput } from './SearchInput';

interface SearchResult {
  id: number;
  title: string;
  type: 'Subject' | 'Task' | 'Assignment' | 'Quiz' | 'Note';
}

interface GlobalSearchProps {
  setActiveTab: (tab: string) => void;
}

export default function GlobalSearch({ setActiveTab }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (response.ok) {
          const data = await response.json();
          setResults(data);
        }
      } catch (error) {
        console.error("Failed to perform global search:", error);
      } finally {
        setLoading(false);
        setIsOpen(true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Subject': return 'school';
      case 'Task': return 'task_alt';
      case 'Assignment': return 'assignment';
      case 'Quiz': return 'quiz';
      case 'Note': return 'description';
      default: return 'search';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Subject': return 'text-blue-400 bg-blue-400/10';
      case 'Task': return 'text-green-400 bg-green-400/10';
      case 'Assignment': return 'text-orange-400 bg-orange-400/10';
      case 'Quiz': return 'text-purple-400 bg-purple-400/10';
      case 'Note': return 'text-teal-400 bg-teal-400/10';
      default: return 'text-slate-500 bg-slate-400/10';
    }
  };

  return (
    <div className="flex items-center justify-end gap-2.5 sm:gap-3 w-full">
      <div className="relative group w-full flex-1 min-w-0" ref={searchRef}>
        <SearchInput
          ref={inputRef}
          value={query}
          onChange={setQuery}
          onFocus={() => { if (query.trim()) setIsOpen(true); }}
          placeholder="Search..."
          wrapperClassName="w-full min-w-0"
          className="rounded-2xl shadow-[0_2px_14px_rgba(15,23,42,0.04)]"
        />

        {isOpen && (
          <div className="absolute top-full left-0 w-full mt-2 bg-[var(--color-surface-strong)] border border-[var(--color-border)] rounded-3xl shadow-[0_12px_30px_rgba(15,23,42,0.08)] overflow-hidden z-50">
            {loading ? (
              <div className="p-4 text-center text-[var(--color-muted)] text-sm">Searching...</div>
            ) : results.length > 0 ? (
              <ul className="max-h-[300px] overflow-y-auto">
                {results.map((result, index) => (
                  <li key={`${result.type}-${result.id}-${index}`} className="border-b border-[var(--color-border)] last:border-0">
                    <button className="w-full text-left px-4 py-3 hover:bg-[var(--color-surface-alt)] transition-colors flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${getTypeColor(result.type)}`}>
                        <span className="material-symbols-outlined text-[18px]">{getTypeIcon(result.type)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[var(--color-text)] text-sm font-medium truncate">{result.title}</h4>
                        <p className="text-[var(--color-muted)] text-xs uppercase tracking-wider">{result.type}</p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-center text-[var(--color-muted)] text-sm">No results found for "{query}"</div>
            )}
          </div>
        )}
      </div>
      <NotificationBell setActiveTab={setActiveTab} />
    </div>
  );
}
