import Portal from './common/Portal';
import CardActions from './common/CardActions';
import PinButton from './common/PinButton';
import SubjectBadge from './common/SubjectBadge';
import EmptyState from './common/EmptyState';
// from './common/PinBadge';
import React, { useState, useEffect } from 'react';
import { formatAppDate, formatAppDateTime } from '../utils/date';
import { subscribeToAppDataChanges, emitAppDataChanged } from '../utils/realtime';
import ConfirmDeleteModal from './common/ConfirmDeleteModal';
import Button from './common/Button';
import { SearchInput } from './SearchInput';
import { isPendingStatus, isQuizCompleted, normalizeQuizStatus } from '../utils/academic';

interface Quiz {
  id: number;
  title: string;
  description: string;
  subject_id: number;
  start_time: string;
  is_pinned?: boolean;
  status: string;
  is_required: boolean;
  term?: string;
  notes?: string;
  file_url?: string;
  file_name?: string;
  file?: File | null;
}

interface Subject {
  id: number;
  name: string;
  icon: string;
  color: string;
}

export default function Quizzes({ subjectId }: { subjectId?: number }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [subjects, setSubjects] = useState<Record<number, Subject>>({});
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('Pending');

  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'scheduled_date' | 'recently_added' | 'subject' | 'status' | 'az' | 'za'>('scheduled_date');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingQuiz, setViewingQuiz] = useState<Quiz | null>(null);
  const [quizToDelete, setQuizToDelete] = useState<number | null>(null);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [newQuiz, setNewQuiz] = useState({
    title: '',
    description: '',
    subject_id: subjectId ? subjectId.toString() : '',
    start_time: '',
    is_required: false,
    term: 'Pre-Mids',
    notes: '',
    file: null as File | null
  });

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/quizzes/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) emitAppDataChanged();
    } catch (err) {
      console.error(`Failed to update status`, err);
    }
  };

  const fetchData = () => {
    Promise.all([
      fetch('/api/quizzes').then(res => res.json()),
      fetch('/api/subjects').then(res => res.json())
    ])
    .then(([quizzesData, subjectsData]) => {
      setQuizzes(quizzesData);
      
      const subjectMap: Record<number, Subject> = {};
      subjectsData.forEach((sub: Subject) => {
        subjectMap[sub.id] = sub;
      });
      setSubjects(subjectMap);
      
      setLoading(false);
    })
    .catch(err => {
      console.error("Failed to fetch data:", err);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchData();

    const unsubscribe = subscribeToAppDataChanges(() => {
      fetchData();
    });

    const handleOutsideClick = () => {
      setOpenMenuId(null);
      setIsSortDropdownOpen(false);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => {
      unsubscribe();
      window.removeEventListener('click', handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    const handleFabAdd = () => setIsAddModalOpen(true);
    window.addEventListener('fab-add-quiz', handleFabAdd);
    return () => window.removeEventListener('fab-add-quiz', handleFabAdd);
  }, []);

  const handleAddQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', newQuiz.title);
      formData.append('description', newQuiz.description);
      if (newQuiz.subject_id) formData.append('subject_id', newQuiz.subject_id.toString());
      formData.append('start_time', newQuiz.start_time);
      formData.append('is_required', newQuiz.is_required.toString());
      formData.append('term', newQuiz.term);
      if (newQuiz.notes) formData.append('notes', newQuiz.notes);
      if (newQuiz.file) formData.append('file', newQuiz.file);

      const res = await fetch('/api/quizzes', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        setNewQuiz({ title: '', description: '', subject_id: subjectId ? subjectId.toString() : '', start_time: '', is_required: false, term: 'Pre-Mids', notes: '', file: null });
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to add quiz", err);
    }
  };

  const handleEditQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuiz) return;
    try {
      const formData = new FormData();
      formData.append('title', editingQuiz.title);
      formData.append('description', editingQuiz.description);
      if (editingQuiz.subject_id) formData.append('subject_id', editingQuiz.subject_id.toString());
      formData.append('start_time', editingQuiz.start_time);
      formData.append('is_required', editingQuiz.is_required.toString());
      if (editingQuiz.term) formData.append('term', editingQuiz.term);
      if (editingQuiz.notes) formData.append('notes', editingQuiz.notes);
      if (editingQuiz.file) formData.append('file', editingQuiz.file);

      const res = await fetch(`/api/quizzes/${editingQuiz.id}`, {
        method: 'PUT',
        body: formData
      });
      if (res.ok) {
        setIsEditModalOpen(false);
        setEditingQuiz(null);
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to edit quiz", err);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!quizToDelete) return;
    try {
      const res = await fetch(`/api/quizzes/${quizToDelete}`, { method: 'DELETE' });
      if (res.ok) {
        setQuizToDelete(null);
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to delete quiz", err);
    }
  };

  const handlePinQuiz = async (quiz: Quiz, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setQuizzes(prev => prev.map(q => q.id === quiz.id ? { ...q, is_pinned: !q.is_pinned } : q));
    
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/pin`, { 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_pinned: !quiz.is_pinned })
      });
      if (!res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to pin quiz", err);
      fetchData();
    }
  };

  const handleDuplicateQuiz = (quiz: Quiz) => {
    setNewQuiz({
      title: `${quiz.title} (Copy)`,
      description: quiz.description,
      subject_id: quiz.subject_id.toString(),
      start_time: quiz.start_time,
      is_required: quiz.is_required,
      term: quiz.term || 'Pre-Mids',
      notes: quiz.notes || '',
      file: null
    });
    setIsAddModalOpen(true);
  };

  const handleRescheduleQuiz = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setIsEditModalOpen(true);
  };

  const getNormalizedStatus = (quiz: Quiz) => normalizeQuizStatus(quiz.status);

  const getSortedQuizzes = (list: Quiz[]) => {
    const listCopy = [...list];
    return listCopy.sort((a, b) => {
      // Pinned elements always bubble up to the very top
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;

      switch (sortBy) {
        case 'scheduled_date': {
          const dateA = new Date(a.start_time).getTime() || 0;
          const dateB = new Date(b.start_time).getTime() || 0;
          return dateA - dateB;
        }
        case 'recently_added': {
          const idA = Number(a.id) || 0;
          const idB = Number(b.id) || 0;
          return idB - idA;
        }
        case 'subject': {
          const subA = (subjects[a.subject_id]?.name || '').toLowerCase();
          const subB = (subjects[b.subject_id]?.name || '').toLowerCase();
          return subA.localeCompare(subB);
        }
        case 'status': {
          const statA = getNormalizedStatus(a).toLowerCase();
          const statB = getNormalizedStatus(b).toLowerCase();
          if (statA !== statB) return statA.localeCompare(statB);
          return new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
        }
        case 'az': {
          const titleA = (a.title || '').toLowerCase();
          const titleB = (b.title || '').toLowerCase();
          return titleA.localeCompare(titleB);
        }
        case 'za': {
          const titleA = (a.title || '').toLowerCase();
          const titleB = (b.title || '').toLowerCase();
          return titleB.localeCompare(titleA);
        }
        default: {
          const dateA = new Date(a.start_time).getTime() || 0;
          const dateB = new Date(b.start_time).getTime() || 0;
          return dateA - dateB;
        }
      }
    });
  };

  const getSubjectColor = (color: string) => {
    switch (color) {
      case 'orange': return 'bg-orange-50 border-orange-100 text-orange-600';
      case 'purple': return 'bg-purple-50 border-purple-100 text-purple-600';
      case 'blue': return 'bg-blue-50 border-blue-100 text-blue-600';
      case 'teal': return 'bg-teal-50 border-teal-100 text-teal-600';
      default: return 'bg-slate-50 border-[var(--color-border-subtle)] text-slate-600';
    }
  };

  const renderQuiz = (quiz: Quiz) => {
    const subject = subjects[quiz.subject_id];
    const nowTime = new Date();
    const quizTime = new Date(quiz.start_time);
    const normalizedStatus = getNormalizedStatus(quiz);
    const isCompleted = normalizedStatus === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) {
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'schedule' };
    };
    const iconInfo = getIconInfo();

    return (
      <div 
        key={quiz.id} 
        onClick={() => { setViewingQuiz(quiz); setIsViewModalOpen(true); }}
        className={`${quiz.is_pinned ? 'bg-orange-50/50 border-orange-200 ring-1 ring-orange-100 shadow-sm' : 'bg-white border-transparent'} shadow-[var(--shadow-card)] text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-pointer shadow-sm hover-lift relative ${openMenuId === quiz.id ? 'z-[60]' : 'z-10'} ${
          isCompleted ? 'opacity-85 border-[var(--color-border-subtle)]' : 'border-transparent hover:border-orange-200/80'
        } `}
      >
        

        {/* Left Side: Status Icon Container & Details */}
        <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
          {/* Circular Status Icon Container */}
          <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border ${iconInfo.border} ${iconInfo.bg} flex items-center justify-center shrink-0 shadow-sm relative  transition-all duration-300 ease-out`}>
            <span className={`material-symbols-outlined ${iconInfo.text} text-[16px] sm:text-xl block`}>
              {iconInfo.icon}
            </span>
          </div>

          <div className="flex-1 min-w-0 pt-0.5 sm:pt-0">
            {/* Title & Badge Row */}
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
              <h3 className={`card-title ${
                isCompleted ? 'line-through text-[var(--color-text-meta)]' : ''
              }`}>
                {quiz.title}
              </h3>
              {!!quiz.is_required && (
                <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-100 text-red-650 text-xs font-black uppercase tracking-wider">
                  Required
                </span>
              )}
            </div>

            {/* Subtitle / Short Description */}
            <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed mb-1.5 sm:mb-2 line-clamp-1 sm:line-clamp-none">
              {quiz.description || "No description provided."}
            </p>

            {/* Short Tag Pill: e.g. term or Notes */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1 sm:mt-0">
              {quiz.term && (
                <span className="inline-flex px-2 py-0.5 text-xs font-bold text-slate-500 bg-slate-100 border-transparent rounded-[var(--radius-chip)] text-xs text-[var(--color-text-meta)] px-2 py-0.5 max-w-[200px] truncate">
                  {quiz.term}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side Info & Controls (Grid/Flex layout) */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[var(--color-border-subtle)] lg:w-auto w-full font-sans">
          {/* Course Subject badge & Dates */}
          <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
            {subject && (
              <div className="mb-0.5">
                <SubjectBadge name={subject.name} color={subject.color} />
              </div>
            )}
            
            <div className="flex flex-col gap-0.5 font-semibold text-xs sm:text-xs text-slate-500/90">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="material-symbols-outlined text-[12px] sm:text-[13px] block text-[var(--color-text-meta)]">calendar_today</span>
                Scheduled {quizTime.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              
              {normalizedStatus === 'Pending' ? (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-meta)]">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">schedule</span>
                  {quizTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              ) : (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-emerald-600 font-bold">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">check_circle</span>
                  Completed
                </span>
              )}
            </div>
          </div>
          
          {/* Interactive Action Button & Three-dot Actions */}
          <div className="flex items-center gap-2 ml-auto lg:ml-0 shrink-0">
            {normalizedStatus === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Completed'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 bg-white shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {normalizedStatus === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(quiz.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}

            <CardActions>
              <PinButton isPinned={!!quiz.is_pinned} onToggle={(e) => handlePinQuiz(quiz, e)} />
              {/* Interactive 3-dot dropdown menu */}
              <div className="relative shrink-0">
                <button 
                  id={`quiz-menu-trigger-${quiz.id}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId(openMenuId === quiz.id ? null : quiz.id);
                  }}
                  className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-[var(--color-text-meta)] hover:text-slate-800 hover:bg-slate-50 transition-all border-[var(--color-border-subtle)] hover:border-slate-300 active:scale-95 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg sm:text-xl block">more_vert</span>
                </button>
                
                {openMenuId === quiz.id && (
                  <div className="absolute right-0 mt-1.5 bg-white border border-[var(--color-border-subtle)] rounded-2xl shadow-xl py-1.5 w-36 z-30 animate-[fadeIn_0.15s_ease-out]">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingQuiz(quiz);
                        setIsEditModalOpen(true);
                        setOpenMenuId(null);
                      }}
                      className="w-full text-left px-4.5 py-2 hover:bg-orange-50/50 text-xs font-black text-slate-700 hover:text-orange-600 transition-colors flex items-center gap-2 uppercase tracking-wider group"
                    >
                      <span className="material-symbols-outlined text-[15px] text-[var(--color-text-meta)]">edit</span>
                      Edit Quiz
                    </button>

                    <button 
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        handleRescheduleQuiz(quiz);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-black text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[15px] text-[var(--color-text-meta)]">calendar_month</span>
                      Reschedule
                    </button>

                    <div className="h-px bg-slate-150 my-1 mx-3" />
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuizToDelete(quiz.id);
                        setOpenMenuId(null);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-red-50 text-xs font-black text-red-600 hover:text-red-700 transition-colors flex items-center gap-2 uppercase tracking-wider border-t border-[var(--color-border-subtle)]"
                    >
                      <span className="material-symbols-outlined text-[15px] text-red-500">delete</span>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </CardActions>
          </div>
        </div>
      </div>
    );
  };

  const filteredQuizzes = quizzes.filter(quiz => {
    if (subjectId && quiz.subject_id !== subjectId) return false;
    if (selectedSubject !== null && quiz.subject_id !== selectedSubject) return false;
    
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const titleMatch = (quiz.title || '').toLowerCase().includes(q);
      const descMatch = (quiz.description || '').toLowerCase().includes(q);
      const notesMatch = (quiz.notes || '').toLowerCase().includes(q);
      const subjectNameMatch = (subjects[quiz.subject_id]?.name || '').toLowerCase().includes(q);
      return titleMatch || descMatch || notesMatch || subjectNameMatch;
    }
    return true;
  });

  const now = new Date();
  const sortedAndFiltered = getSortedQuizzes(filteredQuizzes);
  const pendingQuizzes = sortedAndFiltered.filter(q => isPendingStatus(q.status, undefined, 'quiz'));
  const completedQuizzes = sortedAndFiltered.filter(q => isQuizCompleted(q.status));

  const filteredPendingQuizzes = pendingQuizzes.filter(q => filter === 'All' || filter === 'Pending');
  const filteredCompletedQuizzes = completedQuizzes.filter(q => filter === 'All' || filter === 'Completed');
  const hasResults = filteredPendingQuizzes.length > 0 || filteredCompletedQuizzes.length > 0;

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6 h-full text-left animate-[fadeIn_0.5s_ease-out]">
      <header className="flex flex-col gap-1 border-b border-[var(--color-border-subtle)] pb-3 pt-1.5 text-left">
        <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">Quizzes</h1>
        <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed">Manage scheduled quizzes and review topics</p>
      </header>

      {/* Dynamic horizontally scrollable Subject Filter Chips */}
      {!subjectId && (
        <div className="relative w-full overflow-hidden">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar relative w-full whitespace-nowrap">
            <button 
              onClick={() => setSelectedSubject(null)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 ease-out cursor-pointer shrink-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-orange-500/25 ${
                selectedSubject === null 
                  ? 'border-transparent text-white shadow-md shadow-orange-500/10' 
                  : 'bg-white text-slate-500 border-[var(--color-border-subtle)] hover:text-slate-800 hover:bg-slate-50'
              }`}
              style={selectedSubject === null ? { color: '#ffffff', backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)', borderColor: 'transparent' } : {}}
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[16px] shrink-0">apps</span>
              <span>All Subjects</span>
            </button>
            {Object.values(subjects)
              .filter((sub: any) => !subjectId || sub.id === subjectId)
              .map((subject: any) => {
                const isActive = selectedSubject === subject.id || subjectId === subject.id;
                return (
                  <button 
                    key={subject.id} 
                    onClick={() => setSelectedSubject(subject.id)}
                    title={subject.name}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 ease-out cursor-pointer shrink-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-orange-500/25 ${
                      isActive
                        ? 'border-transparent text-white shadow-md shadow-orange-500/10' 
                        : 'bg-white text-slate-500 border-[var(--color-border-subtle)] hover:text-slate-800 hover:bg-slate-50'
                    }`}
                    style={isActive ? { color: '#ffffff', backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)', borderColor: 'transparent' } : {}}
                  >
                    <span className="material-symbols-outlined text-[15px] sm:text-[16px] shrink-0" style={{ color: isActive ? '#ffffff' : undefined }}>{subject.icon}</span>
                    <span className="max-w-[124px] truncate block" style={{ color: isActive ? '#ffffff' : undefined }}>{subject.name}</span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Advanced fully functional Search & Sort row */}
      <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 w-full max-w-xl">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search quizzes..."
            wrapperClassName="w-full flex-1"
          />
          <Button 
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Quiz
          </Button>
        </div>
      </div>

      {/* Tabs Row with Badge Counts & Sort UI Indicator */}
      <div className="flex flex-col gap-3 text-left">
        {/* Pill-Style Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar whitespace-nowrap w-full">
          <button 
            type="button"
            onClick={() => setFilter('All')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 ease-out cursor-pointer shrink-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-orange-500/25 ${
              filter === 'All' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-[var(--color-border-subtle)] bg-white text-[var(--color-text-meta)] hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'All' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">dataset</span>
            All
            <span 
              className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${
                filter === 'All' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }`}
              style={filter === 'All' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {sortedAndFiltered.length}
            </span>
          </button>
          
          <button 
            type="button"
            onClick={() => setFilter('Pending')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 ease-out cursor-pointer shrink-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-orange-500/25 ${
              filter === 'Pending' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-[var(--color-border-subtle)] bg-white text-[var(--color-text-meta)] hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'Pending' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">pending_actions</span>
            Pending
            <span 
              className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${
                filter === 'Pending' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }`}
              style={filter === 'Pending' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {pendingQuizzes.length}
            </span>
          </button>
          
          <button 
            type="button"
            onClick={() => setFilter('Completed')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 ease-out cursor-pointer shrink-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-orange-500/25 ${
              filter === 'Completed' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-[var(--color-border-subtle)] bg-white text-[var(--color-text-meta)] hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'Completed' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">done_all</span>
            Completed
            <span 
              className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${
                filter === 'Completed' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }`}
              style={filter === 'Completed' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {completedQuizzes.length}
            </span>
          </button>
        </div>

        {/* Sort dropdown - dynamic, interactive and fully functional */}
        <div className="relative self-start mt-0.5">
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsSortDropdownOpen(!isSortDropdownOpen);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[var(--color-border-subtle)] bg-white text-slate-600 text-xs sm:text-xs font-black uppercase tracking-wider shadow-xs hover:border-slate-300 transition-colors cursor-pointer select-none"
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[16px] text-[var(--color-text-meta)]">swap_vert</span>
            Sort by: <span className="text-slate-900 ml-1 leading-none">
              {sortBy === 'scheduled_date' ? 'Scheduled Date' : 
               sortBy === 'recently_added' ? 'Recently Added' : 
               sortBy === 'subject' ? 'Subject' : 
               sortBy === 'status' ? 'Status' : 
               sortBy === 'az' ? 'A-Z' : 'Z-A'}
            </span>
            <span className="material-symbols-outlined text-[15px] sm:text-[16px] text-[var(--color-text-meta)] ml-1">expand_more</span>
          </button>
          
          {isSortDropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsSortDropdownOpen(false)} />
              <div 
                onClick={(e) => e.stopPropagation()}
                className="absolute left-0 mt-2 bg-white border-[var(--color-border-subtle)] rounded-2xl shadow-xl py-2 w-48 z-20 animate-[fadeIn_0.15s_ease-out] text-left"
              >
                {[
                  { key: 'scheduled_date', label: 'Scheduled Date' },
                  { key: 'recently_added', label: 'Recently Added' },
                  { key: 'subject', label: 'Subject' },
                  { key: 'status', label: 'Status' },
                  { key: 'az', label: 'A-Z' },
                  { key: 'za', label: 'Z-A' }
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSortBy(item.key as any);
                      setIsSortDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4.5 py-2 text-xs sm:text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-between cursor-pointer ${
                      sortBy === item.key 
                        ? 'bg-orange-50 text-orange-600' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                    style={sortBy === item.key ? { color: '#f97316', backgroundColor: '#fff7ed' } : {}}
                  >
                    {item.label}
                    {sortBy === item.key && (
                      <span className="material-symbols-outlined text-[14px]">check</span>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Quizzes List Container */}
      <div className="flex-1 text-center">
        {loading ? (
          <div className="text-center text-slate-500 py-10 font-bold uppercase tracking-wider text-xs">Loading quizzes...</div>
        ) : (
          <>
            {filteredQuizzes.length === 0 || !hasResults ? (
              <EmptyState
                icon={searchQuery.trim() !== '' ? "search" : "quiz"}
                title={searchQuery.trim() !== '' ? "No matching quizzes" : `No ${filter === 'All' ? '' : filter.toLowerCase()} quizzes found`}
                description={searchQuery.trim() !== '' 
                  ? `We couldn't find any quizzes matching "${searchQuery}"`
                  : filter === 'All' 
                    ? (selectedSubject !== null ? "No quizzes match your parameters for this subject." : "No quizzes found. Get started by building one!")
                    : `You don't have any ${filter.toLowerCase()} quizzes at the moment.`}
                actionLabel={filter === 'Completed' ? undefined : "Create First Quiz"}
                onAction={filter === 'Completed' ? undefined : () => setIsAddModalOpen(true)}
              />
            ) : (
              <div className="flex flex-col gap-8 pb-24">
                {filteredPendingQuizzes.length > 0 && (
                  <div className="text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></span>
                        Pending Quizzes
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {filteredPendingQuizzes.length} {filteredPendingQuizzes.length === 1 ? 'Quiz' : 'Quizzes'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-3">
                      {filteredPendingQuizzes.map(renderQuiz)}
                    </div>
                  </div>
                )}

                {filteredCompletedQuizzes.length > 0 && (
                  <div className="text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2 text-emerald-500">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                        Completed Quizzes
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {filteredCompletedQuizzes.length} {filteredCompletedQuizzes.length === 1 ? 'Quiz' : 'Quizzes'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-3">
                      {filteredCompletedQuizzes.map(renderQuiz)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {quizToDelete && (
        <ConfirmDeleteModal
          isOpen={!!quizToDelete}
          onClose={() => setQuizToDelete(null)}
          onConfirm={handleDeleteQuiz}
          title="Delete Quiz"
          message="Are you sure you want to delete this quiz? This action cannot be undone."
          itemType="quiz"
        />
      )}

      {/* Add Quiz Modal - premium layout alignment */}
      {isAddModalOpen && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl animate-[scaleUp_0.25s_ease-out]">
            <div className="flex justify-between items-center mb-4 text-left">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Add New Quiz</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="focus: focus:ring-0 text-[var(--color-text-meta)] hover:text-slate-800 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-50 transition-all cursor-pointer">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            
            <form onSubmit={handleAddQuiz} className="flex flex-col gap-3.5 text-left">
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Title</label>
                <input 
                  required
                  type="text" 
                  value={newQuiz.title}
                  onChange={e => setNewQuiz({...newQuiz, title: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all"
                  placeholder="e.g., Midterm Review Quiz"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Syllabus / Notes</label>
                <textarea 
                  value={newQuiz.notes}
                  onChange={e => setNewQuiz({...newQuiz, notes: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all resize-none h-12 custom-scrollbar"
                  placeholder="e.g., Chapter 3 and 4 syllabus"
                />
              </div>
              
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Description</label>
                <textarea 
                  value={newQuiz.description}
                  onChange={e => setNewQuiz({...newQuiz, description: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all resize-none h-14 custom-scrollbar"
                  placeholder="Add details, instructions or coverage topics..."
                />
              </div>

              <div className={`grid ${subjectId ? 'grid-cols-1' : 'grid-cols-2'} gap-3.5`}>
                {!subjectId && (
                  <div>
                    <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Subject</label>
                    <select 
                      required
                      value={newQuiz.subject_id}
                      onChange={e => setNewQuiz({...newQuiz, subject_id: e.target.value})}
                      className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all cursor-pointer appearance-none"
                    >
                      <option value="">Select Subject</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Date & Time</label>
                  <input 
                    required
                    type="datetime-local" 
                    value={newQuiz.start_time ? new Date(newQuiz.start_time).toISOString().slice(0, 16) : ''}
                    onChange={e => setNewQuiz({...newQuiz, start_time: new Date(e.target.value).toISOString()})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 mt-1">
                <input 
                  type="checkbox" 
                  id="isQuizRequired"
                  checked={newQuiz.is_required}
                  onChange={e => setNewQuiz({...newQuiz, is_required: e.target.checked})}
                  className="w-4 h-4 rounded border-[var(--color-border-subtle)] text-orange-600 focus:ring-orange-500 cursor-pointer"
                />
                <label htmlFor="isQuizRequired" className="text-xs font-semibold text-slate-650 cursor-pointer select-none">
                  This quiz is required
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Term</label>
                  <select 
                    value={newQuiz.term}
                    onChange={e => setNewQuiz({...newQuiz, term: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all cursor-pointer"
                  >
                    <option value="Pre-Mids">Pre-Mids</option>
                    <option value="Post-Mids">Post-Mids</option>
                    <option value="Extra">Extra / Bonus</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Attachment File</label>
                  <input 
                    type="file" 
                    onChange={e => setNewQuiz({...newQuiz, file: e.target.files ? e.target.files[0] : null})}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100 transition-all cursor-pointer mt-0.5"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <Button 
                  type="button" 
                  variant="ghost"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  variant="primary"
                >
                  Add Quiz
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* View Quiz Modal */}
      {isViewModalOpen && viewingQuiz && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl animate-[scaleUp_0.25s_ease-out] text-left">
            <div className="flex justify-between items-center mb-5 border-b border-[var(--color-border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
                  <span className="material-symbols-outlined text-[17px]">{subjects[viewingQuiz.subject_id]?.icon || 'quiz'}</span>
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight leading-none mb-1">Quiz Details</h3>
                  <p className="text-xs text-[var(--color-text-meta)] font-bold uppercase tracking-wider">{subjects[viewingQuiz.subject_id]?.name || 'Class Work'}</p>
                </div>
              </div>
              <button 
                onClick={() => { setIsViewModalOpen(false); setViewingQuiz(null); }} 
                className="focus: focus:ring-0 text-[var(--color-text-meta)] hover:text-slate-800 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-50 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            
            <div className="flex flex-col gap-4.5">
              <div>
                <span className="text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest block mb-1">Quiz Title</span>
                <h4 className="text-base font-black text-slate-900 leading-snug">{viewingQuiz.title}</h4>
              </div>

              {viewingQuiz.notes && (
                <div>
                  <span className="text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest block mb-1">Syllabus / Notes</span>
                  <div className="bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-3 text-xs font-semibold text-slate-700 leading-relaxed max-h-32 overflow-y-auto custom-scrollbar">
                    {viewingQuiz.notes}
                  </div>
                </div>
              )}

              {viewingQuiz.description && (
                <div>
                  <span className="text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest block mb-1">Description</span>
                  <p className="text-slate-650 text-xs font-semibold leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto custom-scrollbar">
                    {viewingQuiz.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 border-t border-b border-[var(--color-border-subtle)] py-4">
                <div>
                  <span className="text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest block mb-1">Date & Time</span>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-850">
                    <span className="material-symbols-outlined text-[16px] text-orange-600">calendar_month</span>
                    {new Date(viewingQuiz.start_time).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
                
                <div>
                  <span className="text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest block mb-1">Term</span>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-850">
                    <span className="material-symbols-outlined text-[16px] text-orange-600">school</span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-100 text-blue-600 text-xs font-black uppercase tracking-wider">
                      {viewingQuiz.term || 'Pre-Mids'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  {viewingQuiz.is_required && (
                    <span className="px-2.5 py-1 rounded-full bg-red-50 border border-red-100 text-red-600 text-xs font-black uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                      Required Quiz
                    </span>
                  )}
                  {getNormalizedStatus(viewingQuiz) === 'Completed' ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-xs font-black uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Completed
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-600 text-xs font-black uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      Pending
                    </span>
                  )}
                </div>

                {viewingQuiz.file_url && (
                  <a 
                    href={viewingQuiz.file_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-orange-600 font-bold uppercase tracking-wider hover:text-orange-700 transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">attach_file</span>
                    <span className="truncate max-w-[125px]">{viewingQuiz.file_name || "Attachment"}</span>
                  </a>
                )}
              </div>

              <div className="mt-5 flex justify-end gap-2.5 border-t border-[var(--color-border-subtle)] pt-4">
                <button 
                  type="button" 
                  onClick={() => { setIsViewModalOpen(false); setViewingQuiz(null); }}
                  className="px-4.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-slate-50 border border-slate-250 text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer"
                >
                  Close
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setIsViewModalOpen(false);
                    setViewingQuiz(null);
                    setEditingQuiz(viewingQuiz);
                    setIsEditModalOpen(true);
                  }}
                  className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer hover:shadow-orange-500/10 active:scale-95 flex items-center gap-1.5 btn-white-text"
                  style={{ background: 'var(--gradient-primary-orange)', color: '#ffffff' }}
                >
                  <span className="material-symbols-outlined text-[15px] font-black" style={{ color: '#ffffff' }}>edit</span>
                  Edit Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
        </Portal>
      )}

      {/* Edit Quiz Modal - matching aesthetic consistency */}
      {isEditModalOpen && editingQuiz && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl animate-[scaleUp_0.25s_ease-out]">
            <div className="flex justify-between items-center mb-4 text-left">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Edit Quiz Details</h3>
              <button onClick={() => { setIsEditModalOpen(false); setEditingQuiz(null); }} className="focus: focus:ring-0 text-[var(--color-text-meta)] hover:text-slate-800 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-50 transition-all cursor-pointer">
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            
            <form onSubmit={handleEditQuiz} className="flex flex-col gap-3.5 text-left">
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Quiz Title</label>
                <input 
                  required
                  type="text" 
                  value={editingQuiz.title}
                  onChange={e => setEditingQuiz({...editingQuiz, title: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all"
                />
              </div>
              
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Syllabus / Notes</label>
                <textarea 
                  value={editingQuiz.notes || ''}
                  onChange={e => setEditingQuiz({...editingQuiz, notes: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all resize-none h-12 custom-scrollbar"
                  placeholder="e.g., chapters 1-4"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Description</label>
                <textarea 
                  required
                  value={editingQuiz.description}
                  onChange={e => setEditingQuiz({...editingQuiz, description: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 focus:bg-white transition-all resize-none h-14 custom-scrollbar"
                />
              </div>

              <div className={`grid ${subjectId ? 'grid-cols-1' : 'grid-cols-2'} gap-3.5`}>
                {!subjectId && (
                  <div>
                    <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Subject</label>
                    <select 
                      required
                      value={editingQuiz.subject_id || ''}
                      onChange={e => setEditingQuiz({...editingQuiz, subject_id: parseInt(e.target.value)} as any)}
                      className="w-full bg-white border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 appearance-none cursor-pointer"
                    >
                      <option value="" disabled>Select Subject</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Date & Time</label>
                  <input 
                    required
                    type="datetime-local" 
                    value={editingQuiz.start_time ? new Date(editingQuiz.start_time).toISOString().slice(0, 16) : ''}
                    onChange={e => setEditingQuiz({...editingQuiz, start_time: new Date(e.target.value).toISOString()})}
                    className="w-full bg-white border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 mt-1">
                <input 
                  type="checkbox" 
                  id="editIsQuizRequired"
                  checked={editingQuiz.is_required}
                  onChange={e => setEditingQuiz({...editingQuiz, is_required: e.target.checked})}
                  className="w-4 h-4 rounded border-[var(--color-border-subtle)] text-orange-600 focus:ring-orange-500 cursor-pointer"
                />
                <label htmlFor="editIsQuizRequired" className="text-xs font-semibold text-slate-650 cursor-pointer select-none">
                  This quiz is required
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Term</label>
                  <select 
                    value={editingQuiz.term || 'Pre-Mids'}
                    onChange={e => setEditingQuiz({...editingQuiz, term: e.target.value})}
                    className="w-full bg-white border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-sm text-slate-900 focus: focus:ring-0 focus:border-orange-500 cursor-pointer"
                  >
                    <option value="Pre-Mids">Pre-Mids</option>
                    <option value="Post-Mids">Post-Mids</option>
                    <option value="Extra">Extra / Bonus</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] mb-1 uppercase tracking-widest">Syllabus File</label>
                  {editingQuiz.file_name && !editingQuiz.file && (
                    <div className="text-xs text-slate-600 mb-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">attach_file</span>
                      <span className="truncate max-w-[100px]">{editingQuiz.file_name}</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    onChange={e => setEditingQuiz({...editingQuiz, file: e.target.files ? e.target.files[0] : null})}
                    className="w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100 cursor-pointer"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <Button 
                  type="button" 
                  variant="ghost"
                  onClick={() => { setIsEditModalOpen(false); setEditingQuiz(null); }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  variant="primary"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
