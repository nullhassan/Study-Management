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
import { isPendingStatus, isTaskCompleted, normalizeTaskStatus } from '../utils/academic';

interface Task {
  id: number;
  title: string;
  description: string;
  subject_id: number;
  due_date: string;
  priority: string;
  status: string;
  is_pinned?: boolean;
  task_type: string;
  is_required: boolean;
  created_at?: string;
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

export default function Tasks({ subjectId }: { subjectId?: number }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Record<number, Subject>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('Pending');
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  
  // Custom search and sort keys
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'due_date' | 'recently_added' | 'priority' | 'subject' | 'status' | 'az' | 'za'>('due_date');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    subject_id: subjectId ? subjectId.toString() : '',
    due_date: '',
    priority: 'Medium',
    task_type: 'Task',
    is_required: false,
    file: null as File | null
  });

  const handlePinTask = async (task: Task, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_pinned: !t.is_pinned } : t));
    
    try {
      const res = await fetch(`/api/tasks/${task.id}/pin`, { 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_pinned: !task.is_pinned })
      });
      if (!res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to pin task", err);
      fetchData();
    }
  };

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(`Failed to update status`, err);
    }
  };

  const fetchData = () => {
    Promise.all([
      fetch('/api/tasks').then(res => res.json()),
      fetch('/api/subjects').then(res => res.json())
    ])
    .then(([tasksData, subjectsData]) => {
      setTasks(tasksData);
      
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
    window.addEventListener('fab-add-task', handleFabAdd);
    return () => window.removeEventListener('fab-add-task', handleFabAdd);
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', newTask.title);
      formData.append('description', newTask.description);
      if (newTask.subject_id) formData.append('subject_id', newTask.subject_id);
      formData.append('due_date', newTask.due_date);
      formData.append('priority', newTask.priority);
      formData.append('task_type', newTask.task_type);
      formData.append('is_required', newTask.is_required.toString());
      if (newTask.file) {
        formData.append('file', newTask.file);
      }

      const res = await fetch('/api/tasks', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        setNewTask({ title: '', description: '', subject_id: subjectId ? subjectId.toString() : '', due_date: '', priority: 'Medium', task_type: 'Task', is_required: false, file: null });
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to add task", err);
    }
  };

  const handleToggleComplete = async (taskId: number, currentStatus: string) => {
    const isCompleted = isTaskCompleted(currentStatus);
    try {
      const res = await fetch(`/api/tasks/${taskId}/complete`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !isCompleted })
      });
      if (res.ok) {
        if (viewingTask && viewingTask.id === taskId) {
          setViewingTask({ ...viewingTask, status: !isCompleted ? 'Completed' : 'Pending' });
        }
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to toggle task", err);
    }
  };

  const getNormalizedStatus = (task: Task) => normalizeTaskStatus(task.status, task.status === 'Completed');

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    try {
      const formData = new FormData();
      formData.append('title', editingTask.title);
      formData.append('description', editingTask.description || '');
      if (editingTask.subject_id) formData.append('subject_id', editingTask.subject_id.toString());
      formData.append('due_date', editingTask.due_date);
      formData.append('priority', editingTask.priority);
      formData.append('task_type', editingTask.task_type);
      formData.append('is_required', editingTask.is_required.toString());
      if (editingTask.file) {
        formData.append('file', editingTask.file);
      }

      const res = await fetch(`/api/tasks/${editingTask.id}`, {
        method: 'PUT',
        body: formData
      });
      if (res.ok) {
        setIsEditModalOpen(false);
        setEditingTask(null);
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to edit task", err);
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    try {
      const res = await fetch(`/api/tasks/${taskToDelete}`, { method: 'DELETE' });
      if (res.ok) {
        setTaskToDelete(null);
        if (viewingTask && viewingTask.id === taskToDelete) {
          setIsViewModalOpen(false);
          setViewingTask(null);
        }
        fetchData();
      }
    } catch (err) {
      console.error("Failed to delete task", err);
    }
  };

  const handleDuplicateTask = async (task: Task) => {
    try {
      const formData = new FormData();
      formData.append('title', `${task.title} (Copy)`);
      formData.append('description', task.description || '');
      if (task.subject_id) formData.append('subject_id', task.subject_id.toString());
      formData.append('due_date', task.due_date);
      formData.append('priority', task.priority);
      formData.append('task_type', task.task_type);
      formData.append('is_required', task.is_required.toString());

      const res = await fetch('/api/tasks', {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to duplicate task", err);
    }
  };

  const handleChangePriority = async (taskId: number, newPriority: string) => {
    try {
      const taskObj = tasks.find(t => t.id === taskId);
      if (!taskObj) return;
      const formData = new FormData();
      formData.append('title', taskObj.title);
      formData.append('description', taskObj.description || '');
      if (taskObj.subject_id) formData.append('subject_id', taskObj.subject_id.toString());
      formData.append('due_date', taskObj.due_date);
      formData.append('priority', newPriority);
      formData.append('task_type', taskObj.task_type);
      formData.append('is_required', taskObj.is_required.toString());

      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: formData
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to change priority", err);
    }
  };


  const subjectTasks = tasks.filter(t => {
    if (subjectId) {
      return t.subject_id === subjectId;
    }
    if (selectedSubject !== null) {
      return t.subject_id === selectedSubject;
    }
    return true;
  });
  

  // Search filter matching assignments & quizzes pattern
  const baseTasks = subjectTasks.filter(task => {
    const subject = subjects[task.subject_id];
    const subjectName = subject?.name || 'General';
    const matchesQuery = 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.task_type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesQuery;
  });

  const sortedBaseTasks = [...baseTasks].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;

    if (sortBy === 'due_date') {
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    }
    if (sortBy === 'recently_added') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortBy === 'az') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'za') {
      return b.title.localeCompare(a.title);
    }
    return 0;
  });

  const pendingTasks = sortedBaseTasks.filter(t => isPendingStatus(t.status, t.status === 'Completed', 'task'));
  const completedTasks = sortedBaseTasks.filter(t => isTaskCompleted(t.status, t.status === 'Completed'));

  const filteredPendingTasks = pendingTasks.filter(t => filter === 'All' || filter === 'Pending');
  const filteredCompletedTasks = completedTasks.filter(t => filter === 'All' || filter === 'Completed');
  const hasResults = filteredPendingTasks.length > 0 || filteredCompletedTasks.length > 0;
  
  const allTasksCount = baseTasks.length;
  const pendingTasksCount = pendingTasks.length;
  const completedTasksCount = completedTasks.length;

  const renderActionMenu = (task: Task) => (
    <div className="relative shrink-0">
      <button 
        type="button"
        title="More Actions"
        onClick={(e) => {
          e.stopPropagation();
          setOpenMenuId(openMenuId === task.id ? null : task.id);
        }}
        className="p-1 rounded-full text-[var(--color-text-meta)] hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer select-none"
      >
        <span className="material-symbols-outlined text-[18px]">more_vert</span>
      </button>

      {openMenuId === task.id && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
          <div 
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 mt-1 bg-white border-[var(--color-border-subtle)] rounded-2xl shadow-xl py-2 w-44 z-20 animate-[fadeIn_0.15s_ease-out] text-left"
          >
            
            <button 
              type="button"
              onClick={() => {
                setViewingTask(task);
                setIsViewModalOpen(true);
                setOpenMenuId(null);
              }}
              className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">visibility</span>
              View Details
            </button>
            <button 
              type="button"
              onClick={() => {
                setEditingTask(task);
                setIsEditModalOpen(true);
                setOpenMenuId(null);
              }}
              className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
              Edit
            </button>
            <button 
              type="button"
              onClick={() => {
                handleDuplicateTask(task);
                setOpenMenuId(null);
              }}
              className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">content_copy</span>
              Duplicate
            </button>
            <div className="border-t border-[var(--color-border-subtle)] my-1"></div>
            <div className="px-4 py-1 text-xs font-bold text-[var(--color-text-meta)] uppercase tracking-wider">Change Priority</div>
            {['Low', 'Medium', 'High'].map(p => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  handleChangePriority(task.id, p);
                  setOpenMenuId(null);
                }}
                className={`w-full text-left px-4 py-1.5 text-xs font-black uppercase tracking-wider transition-colors flex items-center justify-between cursor-pointer ${
                  task.priority === p 
                    ? 'bg-orange-50 text-orange-600' 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{p}</span>
                {task.priority === p && <span className="material-symbols-outlined text-[12px] text-orange-500">check</span>}
              </button>
            ))}
            <div className="border-t border-[var(--color-border-subtle)] my-1"></div>
            <button 
              type="button"
              onClick={() => {
                setTaskToDelete(task.id);
                setOpenMenuId(null);
              }}
              className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-wider text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">delete</span>
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );

  const getSubjectColor = (color: string) => {
    switch (color) {
      case 'orange': return 'bg-orange-50 border-orange-100 text-orange-600';
      case 'purple': return 'bg-purple-50 border-purple-100 text-purple-600';
      case 'blue': return 'bg-blue-50 border-blue-100 text-blue-600';
      case 'teal': return 'bg-teal-50 border-teal-100 text-teal-600';
      default: return 'bg-slate-50 border-[var(--color-border-subtle)] text-slate-600';
    }
  };

  const renderTask = (task: Task) => {
    const subject = task.subject_id ? subjects[task.subject_id] : null;
    const taskDate = task.due_date ? new Date(task.due_date) : null;
    const normalizedStatus = getNormalizedStatus(task);
    const isCompleted = normalizedStatus === 'Completed';

    const getIconInfo = () => {
      if (isCompleted) {
         return { border: 'border-emerald-100', bg: 'bg-emerald-50/75', text: 'text-emerald-500', icon: 'check_circle' };
      }
      return { border: 'border-orange-100', bg: 'bg-orange-50/75', text: 'text-orange-500', icon: 'assignment' };
    };
    const iconInfo = getIconInfo();

    return (
      <div 
        key={task.id} 
        onClick={() => { setViewingTask(task); setIsViewModalOpen(true); }}
        className={`${task.is_pinned ? 'bg-orange-50/50 border-orange-200 ring-1 ring-orange-100 shadow-sm' : 'bg-white border-transparent'} shadow-[var(--shadow-card)] text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-pointer shadow-sm hover-lift relative ${openMenuId === task.id ? 'z-[60]' : 'z-10'} ${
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
                {task.title}
              </h3>
              {task.priority === 'High' && (
                <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-100 text-red-650 text-xs font-black uppercase tracking-wider">
                  Important
                </span>
              )}
            </div>

            {/* Subtitle / Short Description */}
            <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed mb-1.5 sm:mb-2 line-clamp-1 sm:line-clamp-none">
              {task.description || "No description provided."}
            </p>
          </div>
        </div>

        {/* Right Side Info & Controls (Grid/Flex layout) */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[var(--color-border-subtle)] lg:w-auto w-full font-sans">
          {/* Course Subject badge & Dates */}
          <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
            {subject ? (
              <div className="mb-0.5">
                <SubjectBadge name={subject.name} color={subject.color} />
              </div>
            ) : (
                <div className="mb-0.5" />
            )}
            
            <div className="flex flex-col gap-0.5 font-semibold text-xs sm:text-xs text-slate-500/90">
              {taskDate ? (
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="material-symbols-outlined text-[12px] sm:text-[13px] block text-[var(--color-text-meta)]">calendar_today</span>
                    Due {taskDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
              ) : (
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-meta)]">
                    <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">calendar_today</span>
                    No due date
                  </span>
              )}
            </div>
          </div>
          
          {/* Interactive Action Button & Three-dot Actions */}
          <div className="flex items-center gap-2 ml-auto lg:ml-0 shrink-0">
            {normalizedStatus === 'Pending' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Completed'); }}
                className="h-7.5 px-3.5 bg-orange-500 hover:bg-orange-600 text-white font-black shadow-sm rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 bg-white shadow-xs"
              >
                Mark Done
              </button>
            )}
            
            {normalizedStatus === 'Completed' && (
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); handleUpdateStatus(task.id, 'Pending'); }}
                className="h-7.5 px-3.5 border border-[var(--color-border-subtle)] bg-slate-50 hover:bg-slate-100 text-slate-655 font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 ease-out active:scale-95 shadow-xs"
              >
                Reopen
              </button>
            )}

            <CardActions>
              <PinButton isPinned={!!task.is_pinned} onToggle={(e) => handlePinTask(task, e)} />
              {renderActionMenu(task)}
            </CardActions>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6 h-full animate-[fadeIn_0.5s_ease-out]">
      <header className="flex flex-col gap-1 border-b border-[var(--color-border-subtle)] pb-3 pt-1.5 text-left">
        <h2 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">Tasks</h2>
        <p className="text-slate-505 text-xs sm:text-xs font-semibold leading-relaxed">Manage your course tasks, deadlines, and project priorities</p>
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
            placeholder="Search tasks..."
            wrapperClassName="w-full flex-1"
          />
          <Button 
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Task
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
              {allTasksCount}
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
              {pendingTasksCount}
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
              {completedTasksCount}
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
              {sortBy === 'due_date' ? 'Due Date' : 
               sortBy === 'recently_added' ? 'Recently Added' : 
               sortBy === 'priority' ? 'Priority' : 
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
                  { key: 'due_date', label: 'Due Date' },
                  { key: 'recently_added', label: 'Recently Added' },
                  { key: 'priority', label: 'Priority' },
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

      {/* Main Task Cards Container */}
      <div className="flex flex-col gap-6 h-full pb-24">
        {loading ? (
          <div className="text-center text-slate-500 py-10 font-medium">Loading tasks...</div>
        ) : (
          <div className="flex-1 flex flex-col gap-4">
            {!hasResults || baseTasks.length === 0 ? (
              <EmptyState
                icon={searchQuery.trim() !== '' ? "search" : (filter === 'Completed' ? "check_circle" : "task")}
                title={searchQuery.trim() !== '' ? "No matching tasks" : `No ${filter === 'All' ? '' : filter.toLowerCase()} tasks found`}
                description={searchQuery.trim() !== '' 
                  ? `We couldn't find any tasks matching "${searchQuery}"`
                  : filter === 'All' 
                    ? (subjectId ? "You haven't added any tasks for this subject yet." : "You haven't added any tasks yet.")
                    : `You don't have any ${filter.toLowerCase()} tasks at the moment.`}
                actionLabel={filter === 'Completed' ? undefined : "Create First Task"}
                onAction={filter === 'Completed' ? undefined : () => setIsAddModalOpen(true)}
              />
            ) : (
              <div className="flex flex-col gap-3.5">
                {(filter === 'All' || filter === 'Pending') && filteredPendingTasks.length > 0 && (
                  <div className="flex flex-col gap-3.5 text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></span>
                        Pending Tasks
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {filteredPendingTasks.length} {filteredPendingTasks.length === 1 ? 'Task' : 'Tasks'}
                      </span>
                    </div>
                    {filteredPendingTasks.map(renderTask)}
                  </div>
                )}

                {(filter === 'All' || filter === 'Completed') && filteredCompletedTasks.length > 0 && (
                  <div className="flex flex-col gap-3.5 mt-4 text-left animate-[fadeIn_0.3s_ease-out]">
                    <div className="flex items-center justify-between mt-6 mb-5 pb-3 border-b border-[var(--color-border-subtle)] px-1 text-left">
                      <h3 className="text-slate-900 font-bold text-[13px] tracking-wider uppercase flex items-center gap-2 text-emerald-500">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                        Completed Tasks
                      </h3>
                      <span className="font-mono text-xs font-black tracking-widest text-[var(--color-text-meta)] uppercase">
                        {filteredCompletedTasks.length} {filteredCompletedTasks.length === 1 ? 'Task' : 'Tasks'}
                      </span>
                    </div>
                    {filteredCompletedTasks.map(renderTask)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {taskToDelete && (
        <ConfirmDeleteModal
          isOpen={!!taskToDelete}
          onClose={() => setTaskToDelete(null)}
          onConfirm={handleDeleteTask}
          title="Delete Task"
          message="Are you sure you want to delete this task? This action cannot be undone."
          itemType="task"
        />
      )}

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl text-left max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Add New Task</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-[var(--color-text-meta)] hover:text-slate-800 p-1 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            
            <form onSubmit={handleAddTask} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Task Title</label>
                <input 
                  required
                  type="text" 
                  value={newTask.title}
                  onChange={e => setNewTask({...newTask, title: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2.5 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-colors placeholder:text-[var(--color-text-meta)]"
                  placeholder="e.g., Finish Integration Problem Set"
                />
              </div>
              
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Description (Optional)</label>
                <textarea 
                  value={newTask.description}
                  onChange={e => setNewTask({...newTask, description: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2.5 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-colors resize-none h-20 placeholder:text-[var(--color-text-meta)]"
                  placeholder="Add details, links, instructions..."
                />
              </div>

              <div className={`grid ${subjectId ? 'grid-cols-2' : 'grid-cols-3'} gap-3.5`}>
                {!subjectId && (
                  <div>
                    <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Subject</label>
                    <select 
                      value={newTask.subject_id}
                      onChange={e => setNewTask({...newTask, subject_id: e.target.value})}
                      className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all appearance-none"
                    >
                      <option value="">No Subject</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Type</label>
                  <select 
                    value={newTask.task_type}
                    onChange={e => setNewTask({...newTask, task_type: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all appearance-none"
                  >
                    <option value="Task">Task</option>
                    <option value="Project">Project</option>
                    <option value="Presentation">Presentation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Due Date</label>
                  <input 
                    type="date" 
                    value={newTask.due_date.split('T')[0]}
                    onChange={e => setNewTask({...newTask, due_date: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-1.5 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-2">Priority Level</label>
                <div className="flex gap-2">
                  {['Low', 'Medium', 'High'].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewTask({...newTask, priority: p})}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        newTask.priority === p 
                          ? p === 'High' ? 'bg-red-50 border-red-500/50 text-red-600' 
                            : p === 'Medium' ? 'bg-amber-50 border-amber-500/50 text-amber-600'
                            : 'bg-blue-50 border-blue-500/50 text-blue-600'
                          : 'bg-slate-50/50 border-[var(--color-border-subtle)] text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5 mt-1">
                <input 
                  type="checkbox" 
                  id="isRequired"
                  checked={newTask.is_required}
                  onChange={e => setNewTask({...newTask, is_required: e.target.checked})}
                  className="w-4 h-4 rounded border-[var(--color-border-subtle)] text-orange-500 focus:ring-orange-500"
                />
                <label htmlFor="isRequired" className="text-xs text-slate-705 font-bold cursor-pointer select-none">
                  This task is required
                </label>
              </div>

              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Attachment (Optional)</label>
                <input 
                  type="file" 
                  onChange={e => setNewTask({...newTask, file: e.target.files ? e.target.files[0] : null})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-1.5 text-xs text-slate-650 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-black file:uppercase file:bg-orange-50 file:text-orange-500 hover:file:bg-orange-100 transition-colors"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2.5 border-t border-[var(--color-border-subtle)] pt-3">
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
                  Add Task
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Edit Task Modal */}
      {isEditModalOpen && editingTask && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl text-left max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Edit Task</h3>
              <button onClick={() => { setIsEditModalOpen(false); setEditingTask(null); }} className="text-[var(--color-text-meta)] hover:text-slate-800 p-1 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            
            <form onSubmit={handleEditTask} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Task Title</label>
                <input 
                  required
                  type="text" 
                  value={editingTask.title}
                  onChange={e => setEditingTask({...editingTask, title: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2.5 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Description (Optional)</label>
                <textarea 
                  value={editingTask.description || ''}
                  onChange={e => setEditingTask({...editingTask, description: e.target.value})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-4 py-2.5 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all resize-none h-20"
                />
              </div>

              <div className={`grid ${subjectId ? 'grid-cols-2' : 'grid-cols-3'} gap-3.5`}>
                {!subjectId && (
                  <div>
                    <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Subject</label>
                    <select 
                      value={editingTask.subject_id || ''}
                      onChange={e => setEditingTask({...editingTask, subject_id: e.target.value ? parseInt(e.target.value) : null} as any)}
                      className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all appearance-none"
                    >
                      <option value="">No Subject</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Type</label>
                  <select 
                    value={editingTask.task_type || 'Task'}
                    onChange={e => setEditingTask({...editingTask, task_type: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-2 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all appearance-none"
                  >
                    <option value="Task">Task</option>
                    <option value="Project">Project</option>
                    <option value="Presentation">Presentation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Due Date</label>
                  <input 
                    type="date" 
                    value={editingTask.due_date ? editingTask.due_date.split('T')[0] : ''}
                    onChange={e => setEditingTask({...editingTask, due_date: e.target.value})}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-1.5 text-xs text-slate-900 focus: focus:ring-0 focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-2">Priority Level</label>
                <div className="flex gap-2">
                  {['Low', 'Medium', 'High'].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setEditingTask({...editingTask, priority: p})}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        editingTask.priority === p 
                          ? p === 'High' ? 'bg-red-50 border-red-500/50 text-red-600' 
                            : p === 'Medium' ? 'bg-amber-50 border-amber-500/50 text-amber-600'
                            : 'bg-blue-50 border-blue-500/50 text-blue-600'
                          : 'bg-slate-50/50 border-[var(--color-border-subtle)] text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2.5 mt-1">
                <input 
                  type="checkbox" 
                  id="editIsRequired"
                  checked={editingTask.is_required}
                  onChange={e => setEditingTask({...editingTask, is_required: e.target.checked})}
                  className="w-4 h-4 rounded border-[var(--color-border-subtle)] text-orange-500 focus:ring-orange-500"
                />
                <label htmlFor="editIsRequired" className="text-xs text-slate-705 font-bold cursor-pointer select-none">
                  This task is required
                </label>
              </div>

              <div>
                <label className="block text-xs font-black text-[var(--color-text-meta)] uppercase tracking-widest mb-1.5">Attachment (Optional)</label>
                {editingTask.file_name && !editingTask.file && (
                  <div className="text-xs text-slate-600 mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px]">attach_file</span>
                    Current: {editingTask.file_name}
                  </div>
                )}
                <input 
                  type="file" 
                  onChange={e => setEditingTask({...editingTask, file: e.target.files ? e.target.files[0] : null})}
                  className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-xl px-3 py-1.5 text-xs text-slate-650 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-black file:uppercase file:bg-orange-50 file:text-orange-500 hover:file:bg-orange-100 transition-colors"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2.5 border-t border-[var(--color-border-subtle)] pt-3">
                <Button 
                  type="button" 
                  variant="ghost"
                  onClick={() => { setIsEditModalOpen(false); setEditingTask(null); }}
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

      {/* View Task Details Modal */}
      {isViewModalOpen && viewingTask && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl text-left">
            <div className="flex justify-between items-center mb-5">
              <span className="inline-flex px-3 py-1 rounded-full bg-orange-50 border border-orange-100 text-orange-650 text-xs font-black uppercase tracking-wider">
                {viewingTask.task_type} Details
              </span>
              <button 
                onClick={() => { setIsViewModalOpen(false); setViewingTask(null); }} 
                className="text-[var(--color-text-meta)] hover:text-slate-800 p-1 rounded-full bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-2">
              {viewingTask.title}
            </h3>

            {viewingTask.description ? (
              <p className="text-slate-600 text-xs font-medium leading-relaxed mb-6 bg-slate-50 p-4 rounded-2xl border border-[var(--color-border-subtle)] max-h-40 overflow-y-auto no-scrollbar">
                {viewingTask.description}
              </p>
            ) : (
              <p className="text-[var(--color-text-meta)] text-xs italic mb-6">No description provided for this task.</p>
            )}

            <div className="flex flex-col gap-3 mb-6">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-meta)] font-extrabold uppercase tracking-wider text-xs">Subject</span>
                <span className="text-slate-800 font-bold">
                  {subjects[viewingTask.subject_id]?.name || 'General'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-meta)] font-extrabold uppercase tracking-wider text-xs">Due Date</span>
                <span className="text-slate-800 font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-orange-500">event</span>
                  {getNormalizedStatus(viewingTask) === 'Completed' ? 'Completed' : formatAppDate(viewingTask.due_date)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-meta)] font-extrabold uppercase tracking-wider text-xs">Priority</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide border ${
                  viewingTask.priority === 'High'
                    ? 'bg-red-50 border-red-100 text-red-650'
                    : viewingTask.priority === 'Medium'
                    ? 'bg-amber-50 border-amber-100 text-amber-600'
                    : 'bg-blue-50 border-blue-105 text-blue-600'
                }`}>
                  {viewingTask.priority}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--color-border-subtle)]">
                <span className="text-[var(--color-text-meta)] font-extrabold uppercase tracking-wider text-xs">Status</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${
                  getNormalizedStatus(viewingTask) === 'Completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                }`}>
                  {getNormalizedStatus(viewingTask)}
                </span>
              </div>
              {viewingTask.file_name && (
                <div className="flex items-center justify-between text-xs py-1.5">
                  <span className="text-[var(--color-text-meta)] font-extrabold uppercase tracking-wider text-xs">Attachment</span>
                  <a 
                    href={viewingTask.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange-500 hover:underline font-bold flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">attach_file</span>
                    {viewingTask.file_name}
                  </a>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5">
              <button 
                onClick={() => {
                  setIsViewModalOpen(false);
                  setViewingTask(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-505 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Close
              </button>
              <button 
                onClick={() => {
                  setIsViewModalOpen(false);
                  setViewingTask(null);
                  setEditingTask(viewingTask);
                  setIsEditModalOpen(true);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#FF6B00] text-white flex items-center gap-1.5 btn-white-text"
                style={{ background: 'var(--gradient-primary-orange)' }}
              >
                <span className="material-symbols-outlined text-[14px]">edit</span>
                Edit Task
              </button>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
