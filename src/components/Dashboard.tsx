import React, { useState, useEffect } from 'react';
import { formatAppDate, formatAppDateTime } from '../utils/date';
import { useAppContext } from '../context/AppContext';
import { subscribeToAppDataChanges } from '../utils/realtime';
import StatusPill from './common/StatusPill';
import { resolveDashboardItemTarget } from '../utils/dashboard';
import { getAcademicDueDate, getAcademicUrgencyBucket, normalizeAssignmentStatus, normalizeQuizStatus, normalizeTaskStatus } from '../utils/academic';

interface Subject {
  id: number;
  name: string;
  professor: string;
  progress: number;
  status: string;
  icon: string;
  color: string;
}

interface DashboardProps {
  setActiveTab: (tab: string) => void;
  onAcademicRoute?: (tab: 'assignments' | 'quizzes' | 'tasks', subjectId?: number | null) => void;
  onSubjectSelect?: (subjectId: number) => void;
}

export default function Dashboard({ setActiveTab, onAcademicRoute, onSubjectSelect }: DashboardProps) {
  const { user } = useAppContext();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const loadData = () => {
    Promise.all([
      fetch('/api/subjects').then(res => res.json()),
      fetch('/api/stats').then(res => res.json()),
      fetch('/api/reminders').then(res => res.json()),
      fetch('/api/assignments').then(res => res.json()),
      fetch('/api/quizzes').then(res => res.json()),
      fetch('/api/tasks').then(res => res.json())
    ])
      .then(([subjectsData, statsData, remindersData, assignmentsData, quizzesData, tasksData]) => {
        setSubjects(subjectsData);
        if (statsData.streak !== undefined) {
          setStreak(statsData.streak);
        }
        setReminders(remindersData);
        setAssignments(assignmentsData);
        setQuizzes(quizzesData);
        setTasks(tasksData);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load dashboard data:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();

    const unsubscribe = subscribeToAppDataChanges(() => {
      loadData();
    });

    return unsubscribe;
  }, []);

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
  const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const overdueAssignments = assignments.filter((assignment: any) => {
    if (normalizeAssignmentStatus(assignment.status) === 'Completed') return false;
    const dueDate = getAcademicDueDate(assignment);
    return dueDate && dueDate < startOfToday;
  }).slice(0, 3);

  const dueTodayAssignments = assignments.filter((assignment: any) => {
    if (normalizeAssignmentStatus(assignment.status) === 'Completed') return false;
    const dueDate = getAcademicDueDate(assignment);
    return dueDate && dueDate >= startOfToday && dueDate <= endOfToday;
  }).slice(0, 3);

  const upcomingAssignments = assignments.filter((assignment: any) => {
    if (normalizeAssignmentStatus(assignment.status) === 'Completed') return false;
    const dueDate = getAcademicDueDate(assignment);
    return dueDate && dueDate > endOfToday && dueDate <= nextWeek;
  }).slice(0, 3);

  const upcomingQuizzes = quizzes.filter((quiz: any) => {
    if (normalizeQuizStatus(quiz.status) === 'Completed') return false;
    const dueDate = getAcademicDueDate(quiz);
    return dueDate && dueDate > new Date() && dueDate <= nextWeek;
  }).slice(0, 3);

  const incompleteTasks = tasks.filter((task: any) => normalizeTaskStatus(task.status, task.completed) !== 'Completed').slice(0, 3);

  const priorityGroups = [
    { title: 'Overdue', tone: 'warning', items: overdueAssignments.map(item => ({ ...item, type: 'assignment' })), icon: 'warning', subtitle: 'Needs attention' },
    { title: 'Due Today', tone: 'pending', items: dueTodayAssignments.map(item => ({ ...item, type: 'assignment' })), icon: 'today', subtitle: 'Today’s work' },
    { title: 'Upcoming Assignments', tone: 'submitted', items: upcomingAssignments.map(item => ({ ...item, type: 'assignment' })), icon: 'assignment_turned_in', subtitle: 'This week' },
    { title: 'Upcoming Quizzes', tone: 'neutral', items: upcomingQuizzes.map(item => ({ ...item, type: 'quiz' })), icon: 'quiz', subtitle: 'Scheduled' },
    { title: 'Incomplete Tasks', tone: 'completed', items: incompleteTasks.map(item => ({ ...item, type: 'task' })), icon: 'checklist', subtitle: 'Open items' },
  ];

  const getPriorityToneStyles = (tone: string) => {
    const blueGlass = {
      shell: 'border-blue-200/80 bg-[linear-gradient(135deg,rgba(239,246,255,0.92),rgba(255,255,255,0.72))] text-blue-700 shadow-[0_12px_30px_rgba(59,130,246,0.08)]',
      iconWrap: 'bg-white/60 text-blue-700 border border-blue-200/80',
      badge: 'bg-white/70 text-blue-700 border border-blue-200/80',
      item: 'border-blue-200/80 bg-white/35 hover:bg-white/60 hover:border-blue-300/80',
      glow: 'from-blue-200/25 via-blue-100/18 to-transparent',
    };

    switch (tone) {
      case 'warning':
      case 'pending':
      case 'submitted':
      case 'neutral':
      case 'completed':
      default:
        return blueGlass;
    }
  };

  const handlePriorityItemClick = (item: any, fallbackTab = 'subjects') => {
    const target = resolveDashboardItemTarget({
      type: item?.type ?? item?.kind ?? item?.category ?? 'general',
      subject_id: item?.subject_id ?? item?.subjectId ?? null,
    });

    if (target.subjectId && target.tab === 'subject_detail') {
      if (onSubjectSelect) {
        onSubjectSelect(target.subjectId);
        return;
      }
      setActiveTab('subject_detail');
      return;
    }

    if ((target.tab === 'assignments' || target.tab === 'quizzes' || target.tab === 'tasks') && onAcademicRoute) {
      onAcademicRoute(target.tab, target.subjectId);
      return;
    }

    setActiveTab(target.tab || fallbackTab);
  };

  const getColorClasses = (color: string) => {
    const normalized = (color || 'orange').toLowerCase();

    const themeMap: Record<string, any> = {
      orange: {
        bg: 'bg-orange-600',
        text: 'text-orange-600 font-bold',
        border: 'border-orange-200 bg-orange-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(249,115,22,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(249,115,22,0.16)]',
        hoverBorder: 'group-hover:border-orange-300',
        hoverText: 'group-hover:text-orange-600',
        bgLight: 'bg-orange-50',
        accentBadge: 'bg-orange-50 text-orange-700 border border-orange-200',
        progressColor: '#f97316',
        progressGradient: 'linear-gradient(90deg, #f97316 0%, #fb923c 100%)'
      },
      purple: {
        bg: 'bg-purple-600',
        text: 'text-purple-600 font-bold',
        border: 'border-purple-200 bg-purple-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(168,85,247,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(168,85,247,0.16)]',
        hoverBorder: 'group-hover:border-purple-300',
        hoverText: 'group-hover:text-purple-600',
        bgLight: 'bg-purple-50',
        accentBadge: 'bg-purple-50 text-purple-700 border border-purple-200',
        progressColor: '#a855f7',
        progressGradient: 'linear-gradient(90deg, #a855f7 0%, #c084fc 100%)'
      },
      blue: {
        bg: 'bg-blue-600',
        text: 'text-blue-600 font-bold',
        border: 'border-blue-200 bg-blue-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(59,130,246,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(59,130,246,0.16)]',
        hoverBorder: 'group-hover:border-blue-300',
        hoverText: 'group-hover:text-blue-600',
        bgLight: 'bg-blue-50',
        accentBadge: 'bg-blue-50 text-blue-700 border border-blue-200',
        progressColor: '#3b82f6',
        progressGradient: 'linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%)'
      },
      teal: {
        bg: 'bg-teal-600',
        text: 'text-teal-600 font-bold',
        border: 'border-teal-200 bg-teal-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(20,184,166,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(20,184,166,0.16)]',
        hoverBorder: 'group-hover:border-teal-300',
        hoverText: 'group-hover:text-teal-600',
        bgLight: 'bg-teal-50',
        accentBadge: 'bg-teal-50 text-teal-700 border border-teal-200',
        progressColor: '#14b8a6',
        progressGradient: 'linear-gradient(90deg, #14b8a6 0%, #2dd4bf 100%)'
      },
      emerald: {
        bg: 'bg-emerald-600',
        text: 'text-emerald-600 font-bold',
        border: 'border-emerald-200 bg-emerald-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(16,185,129,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(16,185,129,0.16)]',
        hoverBorder: 'group-hover:border-emerald-300',
        hoverText: 'group-hover:text-emerald-600',
        bgLight: 'bg-emerald-50',
        accentBadge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        progressColor: '#10b981',
        progressGradient: 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
      },
      rose: {
        bg: 'bg-rose-600',
        text: 'text-rose-600 font-bold',
        border: 'border-rose-200 bg-rose-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(244,63,94,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(244,63,94,0.16)]',
        hoverBorder: 'group-hover:border-rose-300',
        hoverText: 'group-hover:text-rose-600',
        bgLight: 'bg-rose-50',
        accentBadge: 'bg-rose-50 text-rose-700 border border-rose-200',
        progressColor: '#f43f5e',
        progressGradient: 'linear-gradient(90deg, #f43f5e 0%, #fb7185 100%)'
      },
      cyan: {
        bg: 'bg-cyan-600',
        text: 'text-cyan-600 font-bold',
        border: 'border-cyan-200 bg-cyan-50/40',
        shadow: 'shadow-[0_2px_12px_rgba(34,211,238,0.12)]',
        hoverShadow: 'group-hover:shadow-[0_4px_24px_rgba(34,211,238,0.16)]',
        hoverBorder: 'group-hover:border-cyan-300',
        hoverText: 'group-hover:text-cyan-600',
        bgLight: 'bg-cyan-50',
        accentBadge: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
        progressColor: '#06b6d4',
        progressGradient: 'linear-gradient(90deg, #06b6d4 0%, #67e8f9 100%)'
      }
    };

    return themeMap[normalized] ?? themeMap.orange;
  };

  return (
    <div className="flex flex-col animate-[fadeIn_0.5s_ease-out]">


      {/* Main Welcoming Header and Streak Module */}
      <div className="mt-4 sm:mt-[26px] grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-6 items-center text-left">
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <h1 className="text-[26px] sm:text-[34px] lg:text-[42px] font-title font-black text-[var(--color-text)] tracking-[-0.05em] leading-[0.95]">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff5100] to-[#ff7820] font-extrabold">{user.name || 'Student'}</span>
          </h1>
          <p className="text-[var(--color-muted)] text-[12px] sm:text-[13.5px] lg:text-[14px] tracking-[0.02em] leading-relaxed max-w-2xl">
            Every great achievement begins with the decision to try. Keep pushing forward, <span className="text-[var(--color-text)] tracking-tight font-bold">your potential is limitless!</span>
          </p>
        </div>
        
        {/* Streak card designed like a premium fitness dashboard ring */}
        <div className="rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between h-[68px] sm:h-[90px] border border-[var(--color-border)] bg-[linear-gradient(135deg,#fffdfb_0%,#ffffff_100%)] shadow-[0_10px_26px_rgba(15,23,42,0.04)] hover:shadow-[0_14px_30px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all duration-300 ease-out relative overflow-hidden">
          <div className="absolute inset-y-0 right-0 w-20 bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.08),transparent_70%)]" />
          <div className="relative flex flex-col gap-0.5 z-10">
            <h3 className="text-[10px] sm:text-[11px] font-extrabold text-[var(--color-muted)] uppercase tracking-[0.18em]">Study Streak</h3>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[24px] sm:text-[32px] lg:text-[36px] font-title font-black text-[#ff5100] tracking-tight leading-none overflow-hidden">{streak}</span>
              <span className="text-[10px] sm:text-[11px] text-[var(--color-muted)] font-bold uppercase tracking-[0.14em]">days</span>
            </div>
          </div>
          <div className="relative z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--color-primary-border)] flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(249,115,22,0.12)]">
            <span className="material-symbols-outlined text-orange-500 text-[18px] sm:text-[22px] transition-transform duration-300 ease-out">local_fire_department</span>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping"></span>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-orange-500 border border-white"></span>
          </div>
        </div>
      </div>

      <section className="mt-3 sm:mt-5 pb-4 sm:pb-5">
        <div className="flex items-center justify-between mb-2.5 sm:mb-3 border-b border-[var(--color-border)] pb-2 sm:pb-2.5">
          <h3 className="text-[15px] sm:text-base lg:text-[17px] font-title font-bold text-[var(--color-text)] tracking-[-0.02em] flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
            Academic Priority Queue
          </h3>
          <StatusPill label={`${priorityGroups.reduce((sum, group) => sum + group.items.length, 0)} items`} tone="pending" compact />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {priorityGroups.map((group) => {
            const toneStyles = getPriorityToneStyles(group.tone);

            return (
              <div
                key={group.title}
                className={`relative overflow-hidden rounded-2xl border p-3 backdrop-blur-md h-full flex flex-col ${toneStyles.shell}`}
              >
                <div className={`absolute inset-x-0 top-0 h-16 bg-gradient-to-br ${toneStyles.glow} pointer-events-none`} />

                <div className="relative flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`material-symbols-outlined text-[16px] rounded-lg border p-1.5 ${toneStyles.iconWrap}`}>{group.icon}</span>
                    <span className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-700">{group.title}</span>
                  </div>
                  <StatusPill label={String(group.items.length)} tone={group.tone as any} compact />
                </div>

                <div className="relative space-y-2 flex-1">
                  {group.items.length > 0 ? (
                    group.items.map((item: any, index: number) => (
                      <button
                        key={`${group.title}-${item.id || index}`}
                        onClick={() => handlePriorityItemClick(item)}
                        className={`w-full h-[72px] text-left rounded-xl border p-2.5 transition-all duration-200 hover:shadow-sm ${toneStyles.item}`}
                      >
                        <p className="text-[11px] sm:text-[12px] font-black text-slate-900 leading-tight truncate">{item.title || item.name}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-slate-500">
                          {item.subject_name || item.subject_id || 'Academic'}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500 truncate">
                          {item.due_date ? formatAppDate(item.due_date) : item.start_time ? formatAppDate(item.start_time) : 'No date'}
                        </p>
                      </button>
                    ))
                  ) : (
                    <div className="flex h-[72px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/50 p-2.5 text-[10px] uppercase tracking-[0.12em] text-slate-500 text-center">
                      Nothing due
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="pb-4 sm:pb-5">
        <div className="flex items-center justify-between mb-2.5 sm:mb-3 border-b border-[var(--color-border)] pb-2 sm:pb-2.5">
          <h3 className="text-[15px] sm:text-base lg:text-[17px] font-title font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
            My Academic Curriculum
          </h3>
          <div className="flex gap-1 bg-[var(--color-surface-alt)] border border-[var(--color-border)] p-0.5 sm:p-1 rounded-xl sm:rounded-2xl">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all duration-200 ease-out ${viewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-900'}`}
              title="Grid view"
            >
              <span className="material-symbols-outlined text-[16px] sm:text-[18px] flex items-center">grid_view</span>
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all duration-200 ease-out ${viewMode === 'list' ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-900'}`}
              title="List view"
            >
              <span className="material-symbols-outlined text-[16px] sm:text-[18px] flex items-center">list</span>
            </button>
          </div>
        </div>

        <div className={viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" : "flex flex-col gap-3"}>
          {loading ? (
            <div className="col-span-full text-center text-slate-500 py-8 sm:py-12 text-xs sm:text-sm font-medium">Loading subjects...</div>
          ) : (
            subjects.map(subject => {
              const colors = getColorClasses(subject.color);
              return viewMode === 'grid' ? (
                <article key={subject.id} className={`rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col justify-between h-auto bg-white border ${colors.border} shadow-sm hover:shadow-md hover:-translate-y-[2px] active:scale-[0.98] transition-all duration-300 ease-out relative group overflow-hidden`}>
                  <div className="flex justify-between items-start mb-4 sm:mb-6">
                    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl ${colors.bgLight} border ${colors.border} flex items-center justify-center shadow-sm ${colors.hoverShadow} ${colors.hoverBorder} transition-all duration-300 ease-out relative overflow-hidden shrink-0`}>
                      <div className={`absolute inset-0 ${colors.bgLight} opacity-0 group-hover:opacity-100 transition-opacity`}></div>
                      <span className={`material-symbols-outlined text-[18px] sm:text-xl z-10 ${colors.text}`}>{subject.icon}</span>
                    </div>
                    <button 
                      onClick={() => setActiveTab('subjects')}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border ${colors.border} ${colors.bgLight} flex items-center justify-center ${colors.text} ${colors.hoverBorder} tracking-tight transition-all shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[14px] sm:text-[15px]">arrow_forward</span>
                    </button>
                  </div>
                  <div>
                    <h3 className={`text-[15px] sm:text-lg font-title font-extrabold tracking-tight ${colors.text} transition-colors mb-0.5 sm:mb-1 leading-tight`}>{subject.name}</h3>
                    <p className="text-slate-500 text-xs sm:text-xs font-bold uppercase tracking-wider mb-2.5 sm:mb-4">{subject.professor}</p>
                    
                    <div className="space-y-2 sm:space-y-2.5 border-t border-slate-200 pt-2 sm:pt-3">
                      <div className="flex justify-between items-center text-xs sm:text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                        <span>Course Progress</span>
                        <span className="text-slate-900 font-black">{subject.progress}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{
                            width: `${subject.progress}%`,
                            background: subject.progress >= 100
                              ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                              : colors.progressGradient,
                          }}
                        ></div>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 sm:mt-2">
                        <span className={`px-2 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full ${colors.accentBadge} text-xs sm:text-xs font-extrabold uppercase tracking-widest`}>
                          {subject.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              ) : (
                <article key={subject.id} onClick={() => setActiveTab('subjects')} className={`rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex items-center justify-between group bg-white border ${colors.border} shadow-[0_3px_16px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition-all cursor-pointer`}>
                  <div className="flex items-center gap-3 sm:gap-3.5">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl ${colors.bgLight} border ${colors.border} flex items-center justify-center ${colors.text} transition-all shrink-0`}>
                      <span className="material-symbols-outlined text-[18px] sm:text-xl">{subject.icon}</span>
                    </div>
                    <div>
                      <h3 className={`text-[14px] sm:text-[15px] font-title font-extrabold ${colors.text} transition-colors leading-tight mb-0.5`}>{subject.name}</h3>
                      <p className="text-slate-500 text-xs sm:text-xs font-bold uppercase tracking-wider">{subject.professor}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-4 shrink-0 -mr-1">
                    <div className="hidden md:flex flex-col items-end mr-2">
                      <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-1">Progress: {subject.progress}%</span>
                      <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{
                            width: `${subject.progress}%`,
                            background: subject.progress >= 100
                              ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                              : colors.progressGradient,
                          }}
                        ></div>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full ${colors.accentBadge} text-xs font-extrabold uppercase tracking-widest hidden sm:block`}>
                      {subject.status}
                    </span>
                    <button 
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border ${colors.border} ${colors.bgLight} flex items-center justify-center ${colors.text} transition-all`}
                    >
                      <span className="material-symbols-outlined text-[14px] sm:text-[15px]">arrow_forward</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}

        </div>
      </section>

      {reminders.length > 0 && (
        <section className="pb-6">
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 border-b border-[var(--color-border)] pb-2 sm:pb-2.5">
            <h3 className="text-[15px] sm:text-[17px] font-title font-bold text-slate-900 tracking-tight flex items-center gap-2 sm:gap-2.5">
              <span className="w-1.5 sm:w-2 h-1.5 sm:h-2 bg-red-500 rounded-full animate-ping shrink-0"></span>
              Critical Required Milestones
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {reminders.map((reminder: any) => {
              const urgency = getAcademicUrgencyBucket(reminder, reminder.status);
              const urgencyLabel = urgency === 'overdue' ? 'Overdue' : urgency === 'due-today' ? 'Due today' : urgency === 'due-soon' ? 'Due soon' : 'Upcoming';

              return (
                <div key={`${reminder.type}-${reminder.id}`} className="rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between border-l-4 border-red-500 bg-white border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 ease-out">
                  <div className="flex justify-between items-start mb-2 sm:mb-3">
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <div className="w-8 h-8 rounded-xl sm:rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-500 shadow-sm shrink-0">
                        <span className="material-symbols-outlined text-[16px]">
                          {reminder.type === 'task' ? 'task_alt' : reminder.type === 'assignment' ? 'assignment' : 'quiz'}
                        </span>
                      </div>
                      <div>
                        <h4 className="text-slate-900 font-title font-bold text-[13px] sm:text-[14px] leading-tight mb-0.5 line-clamp-1">{reminder.title}</h4>
                        <span className="text-xs sm:text-xs text-red-500 uppercase tracking-widest font-black flex">{reminder.type}</span>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-[0.12em] border border-red-200">
                      {urgencyLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs sm:text-xs font-bold text-slate-500 mt-2 pt-2 sm:pt-3 border-t border-slate-200 uppercase tracking-wider">
                    <span className="material-symbols-outlined text-[12px] sm:text-[13px] flex items-center text-slate-400">schedule</span>
                    <span>Due: {formatAppDateTime(reminder.due_date)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

