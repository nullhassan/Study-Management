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
import {
  isAssignmentCompleted,
  isAssignmentSubmitted,
  isPendingStatus,
  normalizeAssignmentStatus,
} from '../utils/academic';

interface Assignment {
  id: number;
  title: string;
  description: string;
  subject_id: number;
  due_date: string;
  status: string;
  is_pinned?: boolean;
  grade: string | null;
  file_url?: string;
  file_type?: string;
  is_required: boolean;
  term?: string;
}

interface Subject {
  id: number;
  name: string;
  color: string;
}

export default function Assignments({ subjectId }: { subjectId?: number }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [subjects, setSubjects] = useState<Record<number, Subject>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Submitted' | 'Completed'>('Pending');
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = useState<number | null>(null);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    subject_id: subjectId ? subjectId.toString() : '',
    due_date: '',
    is_required: false,
    term: 'Pre-Mids'
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fetchData = () => {
    Promise.all([
      fetch('/api/assignments').then(res => res.json()),
      fetch('/api/subjects').then(res => res.json())
    ])
    .then(([assignmentsData, subjectsData]) => {
      setAssignments(assignmentsData);
      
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

    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleFabAdd = () => setIsAddModalOpen(true);
    window.addEventListener('fab-add-assignment', handleFabAdd);
    return () => window.removeEventListener('fab-add-assignment', handleFabAdd);
  }, []);

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', newAssignment.title);
      formData.append('description', newAssignment.description);
      if (newAssignment.subject_id) formData.append('subject_id', newAssignment.subject_id);
      formData.append('due_date', newAssignment.due_date);
      formData.append('is_required', newAssignment.is_required.toString());
      formData.append('term', newAssignment.term);
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const res = await fetch('/api/assignments', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        setNewAssignment({ title: '', description: '', subject_id: subjectId ? subjectId.toString() : '', due_date: '', is_required: false, term: 'Pre-Mids' });
        setSelectedFile(null);
        emitAppDataChanged();
      } else {
        const errData = await res.json().catch(() => ({}));
        console.error("Failed to add assignment. Server responded with:", res.status, errData);
        alert(`Failed to add assignment: ${errData.error || res.statusText}`);
      }
    } catch (err) {
      console.error("Failed to add assignment network error", err);
      alert("Failed to add assignment due to network error.");
    }
  };

  const handleEditAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAssignment) return;
    try {
      const formData = new FormData();
      formData.append('title', editingAssignment.title);
      formData.append('description', editingAssignment.description);
      if (editingAssignment.subject_id) formData.append('subject_id', editingAssignment.subject_id.toString());
      formData.append('due_date', editingAssignment.due_date);
      formData.append('is_required', editingAssignment.is_required.toString());
      formData.append('term', editingAssignment.term || 'Pre-Mids');
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const res = await fetch(`/api/assignments/${editingAssignment.id}`, {
        method: 'PUT',
        body: formData
      });
      if (res.ok) {
        setIsEditModalOpen(false);
        setEditingAssignment(null);
        setSelectedFile(null);
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to edit assignment", err);
    }
  };

  const handlePinAssignment = async (assignment: Assignment, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setAssignments(prev => prev.map(a => a.id === assignment.id ? { ...a, is_pinned: !a.is_pinned } : a));
    
    try {
      const res = await fetch(`/api/assignments/${assignment.id}/pin`, { 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_pinned: !assignment.is_pinned })
      });
      if (!res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to pin assignment", err);
      fetchData();
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/assignments/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  const handleDeleteAssignment = async () => {
    if (!assignmentToDelete) return;
    try {
      const res = await fetch(`/api/assignments/${assignmentToDelete}`, { method: 'DELETE' });
      if (res.ok) {
        setAssignmentToDelete(null);
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to delete assignment", err);
    }
  };

  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [sortBy, setSortBy] = useState<'due_date' | 'recently_added' | 'oldest_first' | 'subject' | 'status' | 'priority' | 'az' | 'za'>('due_date');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);

  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenMenuId(null);
      setIsSortDropdownOpen(false);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const getAssignmentIcon = (assignment: Assignment, subjectName: string) => {
    const name = (subjectName || '').toLowerCase();
    const title = (assignment.title || '').toLowerCase();
    
    switch (assignment.status) {
      case 'Completed':
        return { icon: 'check_circle', color: 'text-emerald-500', bg: 'bg-emerald-50/75', border: 'border-emerald-100' };
      case 'Submitted':
        return { icon: 'hourglass_top', color: 'text-blue-500', bg: 'bg-blue-50/75', border: 'border-blue-100' };
      default:
        break;
    }

    if (title.includes('problem set') || title.includes('calculus')) {
      return { icon: 'schedule', color: 'text-orange-500', bg: 'bg-orange-50/75', border: 'border-orange-100' };
    }
    if (name.includes('physic') || title.includes('lab') || title.includes('thermo')) {
      return { icon: 'science', color: 'text-purple-500', bg: 'bg-purple-50/75', border: 'border-purple-100' };
    }
    if (title.includes('essay') || title.includes('hamlet') || name.includes('english')) {
      return { icon: 'hourglass_empty', color: 'text-blue-500', bg: 'bg-blue-50/75', border: 'border-blue-100' };
    }
    
    return { icon: 'assignment', color: 'text-orange-500', bg: 'bg-orange-50/75', border: 'border-orange-100' };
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

  const getAssignmentContentHelper = (assignment: Assignment) => {
    const title = (assignment.title || '').toLowerCase();
    const desc = assignment.description || '';
    
    let subtitle = desc;
    let tag = '';
    
    if (title.includes('integration') || title.includes('problem set')) {
      subtitle = 'Solve problems from sections 4.1 to 4.3.';
      tag = 'Sections 4.1 - 4.3';
    } else if (title.includes('thermodynamics') || title.includes('lab report')) {
      subtitle = 'Prepare data tables and analyze the results.';
      tag = 'Lab Report';
    } else if (title.includes('hamlet')) {
      subtitle = 'Critical analysis of themes and characters.';
      tag = '1500 words minimum';
    } else {
      subtitle = desc || 'Complete the assignment questions as instructed.';
      tag = assignment.term || 'Pre-Mids';
    }
    return { subtitle, tag };
  };

  const getSortedAssignments = (list: Assignment[]) => {
    const listCopy = [...list];
    return listCopy.sort((a, b) => {
      // Pinned elements always bubble up to the very top
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;

      switch (sortBy) {
        case 'due_date': {
          const dateA = new Date(a.due_date).getTime() || 0;
          const dateB = new Date(b.due_date).getTime() || 0;
          return dateA - dateB;
        }
        case 'recently_added': {
          const idA = Number(a.id) || 0;
          const idB = Number(b.id) || 0;
          return idB - idA;
        }
        case 'oldest_first': {
          const idA = Number(a.id) || 0;
          const idB = Number(b.id) || 0;
          return idA - idB;
        }
        case 'subject': {
          const subA = (subjects[a.subject_id || 0]?.name || '').toLowerCase();
          const subB = (subjects[b.subject_id || 0]?.name || '').toLowerCase();
          return subA.localeCompare(subB);
        }
        case 'status': {
          const statA = (a.status || '').toLowerCase();
          const statB = (b.status || '').toLowerCase();
          return statA.localeCompare(statB);
        }
        case 'priority': {
          const weightA = a.is_required ? 2 : 1;
          const weightB = b.is_required ? 2 : 1;
          return weightB - weightA;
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
          const dateA = new Date(a.due_date).getTime() || 0;
          const dateB = new Date(b.due_date).getTime() || 0;
          return dateA - dateB;
        }
      }
    });
  };

  const renderAssignmentCard = (assignment: Assignment) => {
    const subject = subjects[assignment.subject_id];
    const normalizedStatus = normalizeAssignmentStatus(assignment.status);
    const iconInfo = getAssignmentIcon(assignment, subject?.color || 'slate');
    const { subtitle, tag } = getAssignmentContentHelper(assignment);
    
    return (
      <div 
        key={assignment.id} 
        className={`${assignment.is_pinned ? 'bg-orange-50/50 border-orange-200 ring-1 ring-orange-100 shadow-sm' : 'bg-white border-transparent'} shadow-[var(--shadow-card)] text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-pointer shadow-sm hover-lift relative ${openMenuId === assignment.id ? 'z-[60]' : 'z-10'} ${
          normalizedStatus === 'Completed' ? 'opacity-85 border-[var(--color-border-subtle)]' : 'border-transparent hover:border-orange-200/80'
        } `}
      >
        {/* Left Side: Status Icon Container & Assignment Details */}
        <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
          {/* Circular Status Icon Container */}
          <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border ${iconInfo.border} ${iconInfo.bg} flex items-center justify-center shrink-0 shadow-sm relative  transition-all duration-300 ease-out`}>
            <span className={`material-symbols-outlined ${iconInfo.color} text-[16px] sm:text-xl block`}>{iconInfo.icon}</span>
          </div>
          
          <div className="flex-1 min-w-0 pt-0.5 sm:pt-0">
            {/* Title & Subject Type Tag */}
            <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
              <h3 className={`card-title ${
                normalizedStatus === 'Completed' ? 'line-through text-[var(--color-text-meta)]' : ''
              }`}>
                {assignment.title}
              </h3>
              {!!assignment.is_required && (
                <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-100 text-red-650 text-xs font-black uppercase tracking-wider">
                  Required
                </span>
              )}
            </div>
            
            {/* Subtitle / Short Description */}
            <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed mb-1.5 sm:mb-2 line-clamp-1 sm:line-clamp-none">
              {subtitle}
            </p>
            
            {/* Short Tag Pill: e.g. Sections / Word count */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1 sm:mt-0">
              {tag && (
                <span className="inline-flex px-2 py-0.5 text-xs font-bold text-slate-500 bg-slate-100 border-transparent rounded-[var(--radius-chip)] text-xs text-[var(--color-text-meta)] px-2 py-0.5">
                  {tag}
                </span>
              )}
              
              {/* Attachment Link if available */}
              {assignment.file_url && (
                <a 
                  href={assignment.file_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors bg-orange-50/50 px-2.5 py-0.5 rounded-lg border border-orange-100/40"
                >
                  <span className="material-symbols-outlined text-xs block">
                    {assignment.file_type?.includes('image') ? 'image' : 'attach_file'}
                  </span>
                  Attachment
                </a>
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
                Due {formatAppDate(assignment.due_date)}
              </span>
              
              {normalizedStatus === 'Pending' ? (
                <span className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-meta)]">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">schedule</span>
                  11:59 PM
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-blue-600 font-bold whitespace-nowrap">
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">send</span>
                  Submitted on {formatAppDate(new Date(new Date(assignment.due_date).getTime() - 2 * 86400000).toISOString())}
                </span>
              )}
            </div>
          </div>
          

          {/* Interactive Action Button & Three-dot Actions */}
          <div className="flex items-center gap-2 ml-auto lg:ml-0 shrink-0">
            {normalizedStatus === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(assignment.id, 'Submitted'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 bg-white shadow-xs"
              >
                Submit
              </button>
            )}
            
            {normalizedStatus === 'Submitted' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(assignment.id, 'Completed'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {normalizedStatus === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(assignment.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}

            <CardActions>
              <PinButton isPinned={!!assignment.is_pinned} onToggle={(e) => handlePinAssignment(assignment, e)} />
              {/* Interactive 3-dot dropdown menu */}
              <div className="relative shrink-0">
                <button 
                  id={`assignment-menu-trigger-${assignment.id}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId(openMenuId === assignment.id ? null : assignment.id);
                  }}
                  className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-[var(--color-text-meta)] hover:text-slate-800 hover:bg-slate-50 transition-all border-[var(--color-border-subtle)] hover:border-slate-300 active:scale-95"
                >
                  <span className="material-symbols-outlined text-lg sm:text-xl block">more_vert</span>
                </button>
                
                {openMenuId === assignment.id && (
                  <div className="absolute right-0 mt-1.5 bg-white border border-[var(--color-border-subtle)] rounded-2xl shadow-xl py-1.5 w-36 z-30 animate-[fadeIn_0.15s_ease-out]">
                    <button 
                      id={`assignment-edit-btn-${assignment.id}`}
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        setEditingAssignment(assignment); 
                        setIsEditModalOpen(true); 
                      }}
                      className="w-full text-left px-4.5 py-2 hover:bg-orange-50/50 text-xs font-black text-slate-700 hover:text-orange-600 transition-colors flex items-center gap-2 uppercase tracking-wider group"
                    >
                      <span className="material-symbols-outlined text-[15px] text-[var(--color-text-meta)] block">edit</span>
                      Edit
                    </button>
                    
                    <button 
                      id={`assignment-delete-btn-${assignment.id}`}
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setOpenMenuId(null);
                        setAssignmentToDelete(assignment.id); 
                      }}
                      className="w-full text-left px-4.5 py-2 hover:bg-rose-50 text-xs font-black text-rose-600 transition-colors flex items-center gap-2 uppercase tracking-wider"
                    >
                      <span className="material-symbols-outlined text-[15px] text-rose-500 block">delete</span>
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

  const subjectAssignments = assignments.filter(a => {
    if (subjectId) {
      return a.subject_id === subjectId;
    }
    if (selectedSubject !== null) {
      return a.subject_id === selectedSubject;
    }
    return true;
  });
  
  const baseAssignments = subjectAssignments.filter(a => {
    // DO NOT filter by tab (filter state) here, only search/subject!
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const titleMatch = (a.title || '').toLowerCase().includes(q);
      const descMatch = (a.description || '').toLowerCase().includes(q);
      const termMatch = (a.term || '').toLowerCase().includes(q);
      const subjectNameMatch = (subjects[a.subject_id]?.name || '').toLowerCase().includes(q);
      return titleMatch || descMatch || termMatch || subjectNameMatch;
    }
    
    return true;
  });

  const sortedBaseAssignments = getSortedAssignments(baseAssignments);

  const pendingAssignments = sortedBaseAssignments.filter(a => normalizeAssignmentStatus(a.status) === 'Pending');
  const submittedAssignments = sortedBaseAssignments.filter(a => normalizeAssignmentStatus(a.status) === 'Submitted');
  const completedAssignments = sortedBaseAssignments.filter(a => normalizeAssignmentStatus(a.status) === 'Completed');
  
  const hasResults = pendingAssignments.filter(a => filter === 'All' || filter === 'Pending').length > 0 || 
                     submittedAssignments.filter(a => filter === 'All' || filter === 'Submitted').length > 0 || 
                     completedAssignments.filter(a => filter === 'All' || filter === 'Completed').length > 0;

  const allAssignmentsCount = baseAssignments.length;
  const pendingAssignmentsCount = pendingAssignments.length;
  const submittedAssignmentsCount = submittedAssignments.length;
  const completedAssignmentsCount = completedAssignments.length;

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6 h-full text-left animate-[fadeIn_0.5s_ease-out]">
      <header className="flex flex-col gap-1 border-b border-[var(--color-border-subtle)] pb-3 pt-1.5">
        <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">
          Assignments
        </h1>
        <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed">
          Track, submit and manage all your course assignments.
        </p>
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
            {Object.values(subjects).map((subject: any) => {
              const isActive = selectedSubject === subject.id;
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

      {/* Advanced search, sorting and list filtering */}
      <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 w-full max-w-xl">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search assignments..."
            wrapperClassName="w-full flex-1"
          />
          <Button 
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Assignment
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
              {allAssignmentsCount}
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
              {pendingAssignmentsCount}
            </span>
          </button>
          
          <button 
            type="button"
            onClick={() => setFilter('Submitted')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 ease-out cursor-pointer shrink-0 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-orange-500/25 ${
              filter === 'Submitted' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-[var(--color-border-subtle)] bg-white text-[var(--color-text-meta)] hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'Submitted' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">check_circle</span>
            Submitted
            <span 
              className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${
                filter === 'Submitted' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }`}
              style={filter === 'Submitted' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {submittedAssignmentsCount}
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
              {completedAssignmentsCount}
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
            Sort by: <span className="text-slate-900 ml-1 leading-none">{sortBy === 'due_date' ? 'Due Date' : sortBy === 'recently_added' ? 'Recently Added' : sortBy === 'oldest_first' ? 'Oldest First' : sortBy === 'subject' ? 'Subject' : sortBy === 'status' ? 'Status' : sortBy === 'priority' ? 'Priority' : sortBy === 'az' ? 'A-Z' : 'Z-A'}</span>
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
                  { key: 'due_date', label: 'Due Date' },
                  { key: 'recently_added', label: 'Recently Added' },
                  { key: 'oldest_first', label: 'Oldest First' },
                  { key: 'subject', label: 'Subject' },
                  { key: 'status', label: 'Status' },
                  { key: 'priority', label: 'Priority' },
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
                    className={`w-full text-left px-4.5 py-2 text-xs sm:text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-between ${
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

      <div className="flex flex-col gap-6 h-full mt-2">
        {loading ? (
          <div className="text-center text-slate-500 py-10">Loading assignments...</div>
        ) : (
          <div className="flex-1 flex flex-col gap-3 w-full">
            
            {/* If there are NO assignments at all in the system */}
            {subjectAssignments.length === 0 ? (
              <EmptyState
                icon="assignment"
                title="No assignments found"
                description={subjectId 
                    ? "You don't have any assignments for this subject yet. Create an assignment to track your homework."
                    : "You don't have any assignments yet. Create an assignment to track your course submissions."}
                actionLabel="Create First Assignment"
                onAction={() => setIsAddModalOpen(true)}
              />
            ) : !hasResults ? (
              <EmptyState
                icon={searchQuery.trim() !== '' ? "search" : "assignment"}
                title={searchQuery.trim() !== '' ? "No matching assignments" : `No ${filter === 'All' ? '' : filter.toLowerCase()} assignments found`}
                description={searchQuery.trim() !== '' 
                  ? `We couldn't find any assignments matching "${searchQuery}"`
                  : filter === 'All' 
                    ? "You don't have any assignments yet." 
                    : `You don't have any ${filter.toLowerCase()} assignments at the moment.`}
              />
            ) : (
              <div className="flex flex-col gap-8 pb-24">
                {(filter === 'All' || filter === 'Pending') && pendingAssignments.length > 0 && (
                  <div className="text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></span>
                        Pending Assignments
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {pendingAssignments.length} {pendingAssignments.length === 1 ? 'Assignment' : 'Assignments'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      {pendingAssignments.map(assignment => renderAssignmentCard(assignment))}
                    </div>
                  </div>
                )}

                {(filter === 'All' || filter === 'Submitted') && submittedAssignments.length > 0 && (
                  <div className="text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2 text-blue-500">
                        <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span>
                        Submitted Assignments
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {submittedAssignments.length} {submittedAssignments.length === 1 ? 'Assignment' : 'Assignments'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      {submittedAssignments.map(assignment => renderAssignmentCard(assignment))}
                    </div>
                  </div>
                )}

                {(filter === 'All' || filter === 'Completed') && completedAssignments.length > 0 && (
                  <div className="text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2 text-emerald-500">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                        Completed Assignments
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {completedAssignments.length} {completedAssignments.length === 1 ? 'Assignment' : 'Assignments'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      {completedAssignments.map(assignment => renderAssignmentCard(assignment))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {assignmentToDelete && (
        <ConfirmDeleteModal
          isOpen={!!assignmentToDelete}
          onClose={() => setAssignmentToDelete(null)}
          onConfirm={handleDeleteAssignment}
          title="Delete Assignment"
          message="Are you sure you want to delete this assignment? This action cannot be undone."
          itemType="assignment"
        />
      )}

      {/* Add Assignment Modal */}
      {isAddModalOpen && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Add New Assignment</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-[var(--color-text-meta)] hover:text-slate-600">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleAddAssignment} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
                <input 
                  required
                  type="text" 
                  value={newAssignment.title}
                  onChange={e => setNewAssignment({...newAssignment, title: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
                  placeholder="e.g., Chapter 4 Essay"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
                <textarea 
                  value={newAssignment.description}
                  onChange={e => setNewAssignment({...newAssignment, description: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors resize-none h-20"
                  placeholder="Add details..."
                />
              </div>

              <div className={`grid ${subjectId ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
                {!subjectId && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
                    <select 
                      value={newAssignment.subject_id}
                      onChange={e => setNewAssignment({...newAssignment, subject_id: e.target.value})}
                      className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors appearance-none"
                    >
                      <option value="">Select Subject</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Due Date</label>
                  <input 
                    required
                    type="date" 
                    value={newAssignment.due_date.split('T')[0]}
                    onChange={e => setNewAssignment({...newAssignment, due_date: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Attachment (Optional)</label>
                <input 
                  type="file" 
                  onChange={e => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 transition-colors text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100"
                />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input 
                  type="checkbox" 
                  id="isAssignmentRequired"
                  checked={newAssignment.is_required}
                  onChange={e => setNewAssignment({...newAssignment, is_required: e.target.checked})}
                  className="w-4 h-4 rounded border-[var(--color-border-subtle)] text-orange-500 focus:ring-orange-500"
                />
                <label htmlFor="isAssignmentRequired" className="text-sm text-slate-700 cursor-pointer">
                  This assignment is required
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Term</label>
                <select 
                  value={newAssignment.term}
                  onChange={e => setNewAssignment({...newAssignment, term: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors appearance-none"
                >
                  <option value="Pre-Mids">Pre-Mids</option>
                  <option value="Post-Mids">Post-Mids</option>
                  <option value="Extra">Extra / Bonus</option>
                </select>
              </div>

              <div className="mt-6 flex justify-end gap-3">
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
                  Add Assignment
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}
      {/* Edit Assignment Modal */}
      {isEditModalOpen && editingAssignment && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">Edit Assignment</h3>
              <button onClick={() => { setIsEditModalOpen(false); setEditingAssignment(null); setSelectedFile(null); }} className="text-[var(--color-text-meta)] hover:text-slate-600">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <form onSubmit={handleEditAssignment} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
                <input 
                  required
                  type="text" 
                  value={editingAssignment.title}
                  onChange={e => setEditingAssignment({...editingAssignment, title: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
                <textarea 
                  value={editingAssignment.description}
                  onChange={e => setEditingAssignment({...editingAssignment, description: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors resize-none h-20"
                />
              </div>

              <div className={`grid ${subjectId ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
                {!subjectId && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
                    <select 
                      value={editingAssignment.subject_id || ''}
                      onChange={e => setEditingAssignment({...editingAssignment, subject_id: e.target.value ? parseInt(e.target.value) : null} as any)}
                      className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors appearance-none"
                    >
                      <option value="">Select Subject</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Due Date</label>
                  <input 
                    required
                    type="date" 
                    value={editingAssignment.due_date ? editingAssignment.due_date.split('T')[0] : ''}
                    onChange={e => setEditingAssignment({...editingAssignment, due_date: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Attachment (Optional)</label>
                <input 
                  type="file" 
                  onChange={e => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 transition-colors text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100"
                />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input 
                  type="checkbox" 
                  id="editIsAssignmentRequired"
                  checked={editingAssignment.is_required}
                  onChange={e => setEditingAssignment({...editingAssignment, is_required: e.target.checked})}
                  className="w-4 h-4 rounded border-[var(--color-border-subtle)] text-orange-500 focus:ring-orange-500"
                />
                <label htmlFor="editIsAssignmentRequired" className="text-sm text-slate-700 cursor-pointer">
                  This assignment is required
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Term</label>
                <select 
                  value={editingAssignment.term || 'Pre-Mids'}
                  onChange={e => setEditingAssignment({...editingAssignment, term: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-slate-900 tracking-tight focus: focus:ring-0 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors appearance-none"
                >
                  <option value="Pre-Mids">Pre-Mids</option>
                  <option value="Post-Mids">Post-Mids</option>
                  <option value="Extra">Extra / Bonus</option>
                </select>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <Button 
                  type="button" 
                  variant="ghost"
                  onClick={() => { setIsEditModalOpen(false); setEditingAssignment(null); setSelectedFile(null); }}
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
