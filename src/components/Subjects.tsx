import Portal from "./common/Portal";
import CardActions from "./common/CardActions";
import PinButton from "./common/PinButton";
import EmptyState from "./common/EmptyState";
import React, { useState, useEffect } from "react";
import { subscribeToAppDataChanges, emitAppDataChanged } from '../utils/realtime';
import ConfirmDeleteModal from './common/ConfirmDeleteModal';
import Button from "./common/Button";
import { SearchInput } from "./SearchInput";

interface Subject {
  id: number;
  name: string;
  professor: string;
  progress: number;
  status: string;
  icon: string;
  color: string;
  completed_assignments?: number;
  completed_quizzes?: number;
  completed_projects?: number;
  expected_assignments?: number;
  expected_quizzes?: number;
  expected_projects?: number;
  is_pinned?: boolean;
}

interface SubjectsProps {
  onSubjectClick?: (id: number) => void;
}

export default function Subjects({ onSubjectClick }: SubjectsProps) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [showQuiz, setShowQuiz] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [stats, setStats] = useState({
    totalSubjects: 0,
    pendingAssignments: 0,
    assignmentsDueToday: 0,
    tasksDone: 0,
    studyTimeHours: 0,
  });

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<number | null>(null);
  const [newSubject, setNewSubject] = useState({
    name: "",
    professor: "",
    icon: "book",
    color: "orange",
    expected_assignments: 4,
    expected_quizzes: 2,
    expected_projects: 1,
  });

  const fetchSubjects = () => {
    setLoading(true);
    Promise.all([
      fetch("/api/subjects").then((res) => res.json()),
      fetch("/api/stats").then((res) => res.json()),
      fetch("/api/assignments").then((res) => res.json()),
      fetch("/api/quizzes").then((res) => res.json()),
    ])
      .then(([subjectsData, statsData, assignmentsData, quizzesData]) => {
        setSubjects(subjectsData);
        setStats(statsData);
        setAssignments(assignmentsData);
        setQuizzes(quizzesData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch subjects data:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchSubjects();

    const unsubscribe = subscribeToAppDataChanges(() => {
      fetchSubjects();
    });

    const slideTimer = setInterval(() => {
      setShowQuiz((prev) => !prev);
    }, 4000);

    return () => {
      unsubscribe();
      clearInterval(slideTimer);
    };
  }, []);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSubject),
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        setNewSubject({
          name: "",
          professor: "",
          icon: "book",
          color: "orange",
          expected_assignments: 4,
          expected_quizzes: 2,
          expected_projects: 1,
        });
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to add subject", err);
    }
  };

  const handleDeleteSubject = async () => {
    if (!subjectToDelete) return;
    try {
      const res = await fetch(`/api/subjects/${subjectToDelete}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSubjectToDelete(null);
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to delete subject", err);
    }
  };

  const handlePinSubject = async (subject: Subject, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setSubjects((prev) =>
      prev.map((s) =>
        s.id === subject.id ? { ...s, is_pinned: !s.is_pinned } : s,
      ),
    );

    try {
      const res = await fetch(`/api/subjects/${subject.id}/pin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pinned: !subject.is_pinned }),
      });
      if (!res.ok) {
        emitAppDataChanged();
      }
    } catch (err) {
      console.error("Failed to pin subject", err);
      fetchSubjects();
    }
  };

  const getPendingAssignmentsCount = (subjectId: number) => {
    const matched = assignments.filter(
      (a) => a.subject_id === subjectId && a.status === "Pending",
    );
    return matched.length;
  };

  const getSubjectClassInfo = (subject: Subject) => {
    const subjectAssignments = assignments.filter(
      (a) => a.subject_id === subject.id && a.status === "Pending",
    );
    const subjectQuizzes = quizzes.filter(
      (q) => q.subject_id === subject.id && q.status !== "Completed" && q.status !== "Submitted"
    );
    
    const pendingCount = subjectAssignments.length + subjectQuizzes.length;
    const pendingWorkStr = pendingCount > 0 ? `${pendingCount} item${pendingCount !== 1 ? 's' : ''}` : 'All caught up';

    // Find nearest deadline
    let nearestDeadline: Date | null = null;
    let nearestType = "";
    
    subjectAssignments.forEach(a => {
      if (a.due_date) {
        const d = new Date(a.due_date);
        if (!nearestDeadline || d < nearestDeadline) {
          nearestDeadline = d;
          nearestType = "Assignment";
        }
      }
    });
    
    subjectQuizzes.forEach(q => {
      if (q.start_time) {
        const d = new Date(q.start_time);
        if (!nearestDeadline || d < nearestDeadline) {
          nearestDeadline = d;
          nearestType = "Quiz";
        }
      }
    });

    let upcomingStr = "No upcoming deadlines";
    if (nearestDeadline) {
      const now = new Date();
      const diffMs = (nearestDeadline as Date).getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      
      if (diffDays < 0) {
        upcomingStr = `${nearestType} overdue`;
      } else if (diffDays === 0) {
        upcomingStr = `${nearestType} due today`;
      } else if (diffDays === 1) {
        upcomingStr = `${nearestType} due tomorrow`;
      } else {
        upcomingStr = `${nearestType} in ${diffDays} days`;
      }
    }
    
    return { 
      pendingWorkStr, 
      upcomingStr,
      assignmentsStr: subjectAssignments.length > 0 ? `${subjectAssignments.length} due soon` : '0 due this week',
      quizStr: subjectQuizzes.length > 0 ? `${subjectQuizzes.length} upcoming` : '0 quizzes scheduled'
    };
  };

  const getThemeColor = (color: string) => {
    switch (color) {
      case "orange":
        return {
          primary: "text-orange-600 bg-orange-500/[0.06] border border-orange-500/15",
          accent: "bg-orange-500",
          gradientBg: "from-orange-500/10 to-orange-500/0",
          badge: "bg-orange-500/[0.06] text-orange-700 border border-orange-500/15",
          focusRing: "focus:border-orange-500 focus:ring-orange-500/20",
          cardHover:
            "hover:border-orange-200 hover:shadow-[0_8px_30px_rgb(249,115,22,0.06)]",
        };
      case "purple":
        return {
          primary: "text-purple-600 bg-purple-500/[0.06] border border-purple-500/15",
          accent: "bg-purple-500",
          gradientBg: "from-purple-500/10 to-purple-500/0",
          badge: "bg-purple-500/[0.06] text-purple-700 border border-purple-500/15",
          focusRing: "focus:border-purple-500 focus:ring-purple-500/20",
          cardHover:
            "hover:border-purple-200 hover:shadow-[0_8px_30px_rgb(168,85,247,0.06)]",
        };
      case "blue":
        return {
          primary: "text-blue-600 bg-blue-500/[0.06] border border-blue-500/15",
          accent: "bg-blue-500",
          gradientBg: "from-blue-500/10 to-blue-500/0",
          badge: "bg-blue-500/[0.06] text-blue-700 border border-blue-500/15",
          focusRing: "focus:border-blue-500 focus:ring-blue-500/20",
          cardHover:
            "hover:border-blue-200 hover:shadow-[0_8px_30px_rgb(59,130,246,0.06)]",
        };
      case "teal":
        return {
          primary: "text-teal-600 bg-teal-500/[0.06] border border-teal-500/15",
          accent: "bg-teal-500",
          gradientBg: "from-teal-500/10 to-teal-500/0",
          badge: "bg-teal-500/[0.06] text-teal-700 border border-teal-500/15",
          focusRing: "focus:border-teal-500 focus:ring-teal-500/20",
          cardHover:
            "hover:border-teal-200 hover:shadow-[0_8px_30px_rgb(20,184,166,0.06)]",
        };
      case "emerald":
        return {
          primary: "text-emerald-600 bg-emerald-500/[0.06] border border-emerald-500/15",
          accent: "bg-emerald-500",
          gradientBg: "from-emerald-500/10 to-emerald-500/0",
          badge: "bg-emerald-500/[0.06] text-emerald-700 border border-emerald-500/15",
          focusRing: "focus:border-emerald-500 focus:ring-emerald-500/20",
          cardHover:
            "hover:border-emerald-200 hover:shadow-[0_8px_30px_rgb(16,185,129,0.06)]",
        };
      case "rose":
        return {
          primary: "text-rose-600 bg-rose-500/[0.06] border border-rose-500/15",
          accent: "bg-rose-500",
          gradientBg: "from-rose-500/10 to-rose-500/0",
          badge: "bg-rose-500/[0.06] text-rose-700 border border-rose-500/15",
          focusRing: "focus:border-rose-500 focus:ring-rose-500/20",
          cardHover:
            "hover:border-rose-200 hover:shadow-[0_8px_30px_rgb(244,63,94,0.06)]",
        };
      default:
        return {
          primary: "text-orange-600 bg-orange-500/[0.06] border border-orange-500/15",
          accent: "bg-orange-500",
          gradientBg: "from-orange-500/10 to-orange-500/0",
          badge: "bg-orange-500/[0.06] text-orange-700 border border-orange-500/15",
          focusRing: "focus:border-orange-500 focus:ring-orange-500/20",
          cardHover:
            "hover:border-orange-200 hover:shadow-[0_8px_30px_rgb(249,115,22,0.06)]",
        };
    }
  };

  const getSubjectProgressColor = (color: string) => {
    switch (color) {
      case 'purple': return '#a855f7';
      case 'blue': return '#3b82f6';
      case 'teal': return '#14b8a6';
      case 'emerald': return '#10b981';
      case 'rose': return '#f43f5e';
      case 'cyan': return '#06b6d4';
      case 'orange':
      default: return '#f97316';
    }
  };

  const availableIcons = [
    "book",
    "functions",
    "science",
    "terminal",
    "language",
    "history",
    "calculate",
    "code",
  ];
  const availableColors = [
    "orange",
    "purple",
    "blue",
    "teal",
    "emerald",
    "rose",
  ];

  const filteredSubjects = subjects
    .filter((subject) => {
      const matchesSearch =
        subject.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        subject.professor.toLowerCase().includes(searchQuery.toLowerCase());
      if (activeFilter === "All") return matchesSearch;
      if (activeFilter === "In Progress")
        return matchesSearch && subject.progress < 100;
      if (activeFilter === "Completed")
        return matchesSearch && subject.progress >= 100;
      return matchesSearch && subject.status === activeFilter;
    })
    .sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      return 0;
    });

  return (
    <div className="flex flex-col gap-3 sm:gap-6 text-left animate-[fadeIn_0.5s_ease-out]">
      {/* 1. Page Header with Title, Breadcrumb and CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1 sm:gap-2 text-xs sm:text-xs font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">
            <span>Dashboard</span>
            <span className="material-symbols-outlined text-xs">
              chevron_right
            </span>
            <span>Academic Docs</span>
            <span className="material-symbols-outlined text-xs">
              chevron_right
            </span>
            <span className="text-orange-650">Subjects</span>
          </div>
          <h1 className="text-[20px] sm:text-2xl lg:text-3xl font-black font-title text-slate-900 tracking-tight leading-tight">
            Academic Curriculum
          </h1>
          <p className="text-[#64748B] text-xs sm:text-xs font-medium max-w-xl">
            Manage your courses, view progress status, and statistics for this
            semester.
          </p>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-3 w-full sm:w-auto mt-1 sm:mt-0">
          <Button
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={
              <span className="material-symbols-outlined text-[16px] sm:text-[18px] text-orange-600 font-bold">
                add
              </span>
            }
            className="w-full sm:w-auto h-[36px] sm:h-10 text-xs sm:text-sm !bg-white !text-orange-600 !border !border-orange-200 hover:!bg-orange-50 hover:!border-orange-300 shadow-sm flex items-center justify-center rounded-xl"
          >
            Add Subject
          </Button>
        </div>
      </div>

      {/* 2. Top Navigation Sub-bar with Local Search query */}
      <div className="flex items-center justify-between gap-4 bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm">
        {/* Search Bar */}
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search subjects or professors..."
          wrapperClassName="w-full"
        />
      </div>

      {/* 3. Four Premium Stat Cards (Fully Responsive Layout) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1 */}
        <div className="group relative bg-white border border-slate-200 rounded-xl sm:rounded-3xl p-3 sm:p-6 flex flex-col items-center justify-center text-center h-24 sm:h-40 hover:border-orange-200 transition-all duration-300 ease-out shadow-[0_2px_12px_rgba(0,0,0,0.015)] hover:shadow-md hover:-translate-y-0.5">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-bl from-orange-500/[0.04] to-transparent rounded-tr-xl sm:rounded-tr-3xl rounded-bl-full pointer-events-none"></div>
          <div className="mb-0.5 sm:mb-2.5 p-1 sm:p-2.5 bg-orange-50 border border-orange-100 rounded-lg sm:rounded-2xl text-orange-655 transition-transform  flex items-center justify-center">
            <span className="material-symbols-outlined text-[15px] sm:text-xl block">
              school
            </span>
          </div>
          <span className="text-slate-450 text-xs sm:text-xs font-black tracking-widest uppercase mb-0.5 sm:mb-1">
            Active Curriculum
          </span>
          <h3 className="text-xl sm:text-3xl font-black font-title text-slate-900 leading-none mb-0.5">
            {stats.totalSubjects}
          </h3>
          <p className="text-xs sm:text-xs text-slate-500 font-bold tracking-wide">
            Enrolled this term
          </p>
        </div>

        {/* Card 2 */}
        <div className="group relative bg-white border border-slate-200 rounded-xl sm:rounded-3xl p-3 sm:p-6 flex flex-col items-center justify-center text-center h-24 sm:h-40 hover:border-orange-200 transition-all duration-300 ease-out shadow-[0_2px_12px_rgba(0,0,0,0.015)] hover:shadow-md hover:-translate-y-0.5">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-bl from-orange-500/[0.04] to-transparent rounded-tr-xl sm:rounded-tr-3xl rounded-bl-full pointer-events-none"></div>
          <div className="mb-0.5 sm:mb-2.5 p-1 sm:p-2.5 bg-orange-50 border border-orange-100 rounded-lg sm:rounded-2xl text-orange-655 transition-transform  flex items-center justify-center">
            <span className="material-symbols-outlined text-[15px] sm:text-xl block">
              assignment_late
            </span>
          </div>
          <span className="text-slate-450 text-xs sm:text-xs font-black tracking-widest uppercase mb-0.5 sm:mb-1">
            Deadlines
          </span>
          <h3 className="text-xl sm:text-3xl font-black font-title text-slate-900 leading-none mb-0.5">
            {stats.pendingAssignments}
          </h3>
          <p className="text-xs sm:text-xs text-red-650 font-black tracking-wide flex items-center gap-0.5 sm:gap-1 justify-center">
            <span className="w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-red-550 animate-pulse"></span>
            <span>{stats.assignmentsDueToday} Due Today</span>
          </p>
        </div>

        {/* Card 3 */}
        <div className="group relative bg-white border border-slate-200 rounded-xl sm:rounded-3xl p-3 sm:p-6 flex flex-col items-center justify-center text-center h-24 sm:h-40 hover:border-orange-200 transition-all duration-300 ease-out shadow-[0_2px_12px_rgba(0,0,0,0.015)] hover:shadow-md hover:-translate-y-0.5">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-bl from-orange-500/[0.04] to-transparent rounded-tr-xl sm:rounded-tr-3xl rounded-bl-full pointer-events-none"></div>
          <div className="mb-0.5 sm:mb-2.5 p-1 sm:p-2.5 bg-orange-50 border border-orange-100 rounded-lg sm:rounded-2xl text-orange-655 transition-transform  flex items-center justify-center">
            <span className="material-symbols-outlined text-[15px] sm:text-xl block">
              task_alt
            </span>
          </div>
          <span className="text-slate-455 text-xs sm:text-xs font-black tracking-widest uppercase mb-0.5 sm:mb-1">
            Milestones
          </span>
          <h3 className="text-xl sm:text-3xl font-black font-title text-slate-900 leading-none mb-0.5">
            {stats.tasksDone}
          </h3>
          <p className="text-xs sm:text-xs text-slate-500 font-bold tracking-wide">
            Excellent tracking
          </p>
        </div>

        {/* Card 4 */}
        <div className="group relative bg-white border border-slate-200 rounded-xl sm:rounded-3xl p-3 sm:p-6 flex flex-col items-center justify-center text-center h-24 sm:h-40 hover:border-orange-200 transition-all duration-300 ease-out shadow-[0_2px_12px_rgba(0,0,0,0.015)] hover:shadow-md hover:-translate-y-0.5">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-bl from-orange-500/[0.04] to-transparent rounded-tr-xl sm:rounded-tr-3xl rounded-bl-full pointer-events-none"></div>
          <div className="mb-0.5 sm:mb-2.5 p-1 sm:p-2.5 bg-orange-50 border border-orange-100 rounded-lg sm:rounded-2xl text-orange-655 transition-transform  flex items-center justify-center">
            <span className="material-symbols-outlined text-[15px] sm:text-xl block">
              timer
            </span>
          </div>
          <span className="text-slate-450 text-xs sm:text-xs font-black tracking-widest uppercase mb-0.5 sm:mb-1">
            Focus Tracker
          </span>
          <h3 className="text-xl sm:text-3xl font-black font-title text-slate-900 leading-none mb-0.5">
            {stats.studyTimeHours}h
          </h3>
          <p className="text-xs sm:text-xs text-slate-500 font-bold tracking-wide">
            Self-monitored logs
          </p>
        </div>
      </section>

      {/* 4. Interactive Filter Tabs with Orange Gradient support */}
      <div className="border-b border-slate-200 pb-1.5 w-full overflow-hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none w-full whitespace-nowrap py-1">
          {["All", "In Progress", "Completed"].map((tab) => {
            const isActive = activeFilter === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                style={
                  isActive
                    ? {
                        backgroundImage:
                          "linear-gradient(180deg, #ff7820 0%, #ff5100 100%)",
                      }
                    : undefined
                }
                className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-xs font-black uppercase tracking-wider rounded-lg sm:rounded-xl transition-all duration-200 ease-out shrink-0 ${
                  isActive
                    ? "text-white shadow-sm shadow-orange-500/10"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {tab === "All" ? "All Courses" : tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Responsive Subject Cards Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 pb-10">
        {loading ? (
          <div className="col-span-full py-16 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">
              Syncing with server database...
            </p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="col-span-full">
            <EmptyState
              icon="search_off"
              title="No subjects found"
              description="Try checking other filter categories or create a custom subject."
            />
          </div>
        ) : (
          filteredSubjects.map((subject) => {
            const colorMeta = getThemeColor(subject.color);
            const isCompleted = subject.status === 'Completed' || subject.progress >= 100;
            return (
              <article
                key={subject.id}
                className={`relative overflow-hidden bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col justify-between group cursor-default transition-all duration-300 ease-out shadow-sm ${colorMeta.cardHover}`}
              >
                {/* Visual Top Highlight */}
                <div
                  className={`absolute top-0 left-0 right-0 ${colorMeta.accent}`}
                  style={{ height: "4px" }}
                ></div>

                {/* Course Details */}
                <div className="space-y-3 sm:space-y-3.5">
                  {/* Top bar inner: Icon box and Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center transition-all duration-300 ease-out ${colorMeta.primary}  shrink-0 shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)]`}
                      >
                        <span className="material-symbols-outlined text-[16px] sm:text-xl">
                          {subject.icon}
                        </span>
                      </div>

                      {/* Status Badges */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 mt-0.5">
                        <span
                          className={`text-xs sm:text-xs font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)] ${
                            isCompleted
                              ? "bg-emerald-500/[0.06] text-emerald-700 border border-emerald-500/15"
                              : colorMeta.badge
                          }`}
                        >
                          {subject.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Title and Instructor */}
                  <div>
                    <h3 className="text-[15px] sm:text-base font-black font-title text-slate-900 leading-tight sm:leading-snug group-hover:text-orange-600 transition-colors duration-200 ease-out">
                      {subject.name}
                    </h3>
                    <p className="text-slate-400 text-xs sm:text-xs font-bold uppercase tracking-wider mt-1 sm:mt-1.5 flex items-center gap-1 sm:gap-1.5">
                      <span className="material-symbols-outlined text-[12px] text-slate-300 shrink-0">
                        account_circle
                      </span>
                      <span className="truncate">
                        {subject.professor || "No Instructor Assigned"}
                      </span>
                    </p>
                  </div>

                  {/* Custom info area containing Next Class and sliding panel */}
                  <div className="flex gap-2.5 mt-4 relative overflow-hidden w-full">
                    {/* Next Class Fixed Section */}
                    <div className="flex-1 bg-[rgba(17,24,39,0.03)] shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)] rounded-lg p-2 flex items-center gap-2 overflow-hidden">
                      <div className={`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center ${colorMeta.primary}`}>
                        <span className="material-symbols-outlined text-[13px] block">
    pending_actions
  </span>
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">
    TO DO
  </p>
  <p className="text-xs text-slate-900 font-extrabold leading-tight truncate">
    {getSubjectClassInfo(subject).pendingWorkStr}
  </p>
                      </div>
                    </div>

                    {/* sliding carousel container */}
                    <div className="flex-1 relative bg-[rgba(17,24,39,0.03)] shadow-[0_0_0_1px_rgba(17,24,39,0.06),0_1px_2px_rgba(17,24,39,0.04)] rounded-lg p-2 overflow-hidden flex items-center">
                      {/* Slide 1: Assignments Due */}
                      <div
                        className="absolute inset-0 p-2 flex items-center gap-2 transition-transform duration-500 ease-out"
                        style={{
                          transform: showQuiz ? "translateY(-110%)" : "translateY(0)",
                        }}
                      >
                        <div
                          className={`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center ${colorMeta.primary}`}
                        >
                          <span className="material-symbols-outlined text-[13px] block">
                            assignment_turned_in
                          </span>
                        </div>
                        <div className="overflow-hidden w-full">
                          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">
    Upcoming
  </p>
  <p className="text-xs text-slate-900 font-extrabold leading-tight truncate">
    {getSubjectClassInfo(subject).upcomingStr}
  </p>
                        </div>
                      </div>

                      {/* Slide 2: Quiz Due */}
                      <div
                        className="absolute inset-0 p-2 flex items-center gap-2 transition-transform duration-500 ease-out"
                        style={{
                          transform: showQuiz ? "translateY(0)" : "translateY(110%)",
                        }}
                      >
                        <div
                          className={`flex-shrink-0 w-7 h-7 rounded flex items-center justify-center ${colorMeta.primary}`}
                        >
                          <span className="material-symbols-outlined text-[13px] block">
                            quiz
                          </span>
                        </div>
                        <div className="overflow-hidden w-full">
                          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider leading-none mb-0.5">
                            Quiz Due
                          </p>
                          <p className="text-xs text-slate-900 font-extrabold leading-tight truncate">
                            {getSubjectClassInfo(subject).quizStr}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress bar and view button */}
                <div className="mt-5 space-y-3 pt-3 border-t border-slate-200">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                    <span className="text-xs text-slate-400 uppercase tracking-widest pl-0.5">
                      Academic Progress
                    </span>
                    <span className="text-slate-900">{subject.progress}%</span>
                  </div>

                  {/* Progress Line */}
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${subject.progress}%`,
                        background: isCompleted
                          ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                          : `linear-gradient(90deg, ${getSubjectProgressColor(subject.color)} 0%, ${getSubjectProgressColor(subject.color)} 100%)`,
                      }}
                    ></div>
                  </div>

                  {/* Action Button */}
                  <div className="pt-1 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSubjectToDelete(subject.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-all duration-200 ease-out w-8 h-8 flex items-center justify-center bg-slate-50 border border-slate-200 hover:bg-red-50 hover:border-red-200 rounded-xl text-slate-400 hover:text-red-500 shadow-sm"
                        title="Remove Course"
                      >
                        <span className="material-symbols-outlined text-[17px]">
                          delete_outline
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-3 ml-auto shrink-0">
                      <button
                        onClick={() =>
                          onSubjectClick && onSubjectClick(subject.id)
                        }
                        className="flex items-center gap-1 text-xs font-black text-orange-600 hover:text-orange-700 hover:gap-1.5 transition-all duration-200 ease-out uppercase tracking-wider cursor-pointer mr-1"
                      >
                        <span>View Details</span>
                        <span className="material-symbols-outlined text-[14px]">
                          arrow_forward
                        </span>
                      </button>

                      <CardActions>
                        <PinButton
                          isPinned={!!subject.is_pinned}
                          onToggle={(e) => handlePinSubject(subject, e)}
                        />
                      </CardActions>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}

        {/* Plus card for New Subjects */}
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="add-subject-card rounded-2xl sm:rounded-3xl p-6 flex flex-col items-center justify-center gap-4 group transition-all duration-300 ease-out min-h-[160px] sm:min-h-[280px]"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all duration-300 ease-out shadow-sm">
            <span className="material-symbols-outlined text-[20px] sm:text-[25px] block">
              add
            </span>
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-[12px] sm:text-sm font-black uppercase tracking-wider transition-colors">
              Add New Subject
            </h3>
            <p className="text-xs sm:text-xs font-medium max-w-[200px] mx-auto transition-colors">
              Create a custom module folder, populate parameters and prepare
              targets
            </p>
          </div>
        </button>
      </section>

      {/* Delete Confirmation Modal */}
      {subjectToDelete && (
        <ConfirmDeleteModal
          isOpen={!!subjectToDelete}
          onClose={() => setSubjectToDelete(null)}
          onConfirm={handleDeleteSubject}
          title="Delete Subject"
          message="Are you sure you want to delete this subject? This action cannot be undone."
          itemType="subject"
        />
      )}

      {/* Add Subject Modal */}
      {isAddModalOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl">
              <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-3">
                <h3 className="text-lg font-black font-title text-slate-900 tracking-tight">
                  Create Academic Module
                </h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-200 p-1.5 rounded-full transition-all"
                >
                  <span className="material-symbols-outlined text-xs block">
                    close
                  </span>
                </button>
              </div>

              <form onSubmit={handleAddSubject} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Subject Name
                  </label>
                  <input
                    required
                    type="text"
                    value={newSubject.name}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, name: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors placeholder-slate-400 text-xs"
                    placeholder="e.g., Computer Architecture"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Instructor (Professor)
                  </label>
                  <input
                    type="text"
                    value={newSubject.professor}
                    onChange={(e) =>
                      setNewSubject({
                        ...newSubject,
                        professor: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors placeholder-slate-400 text-xs"
                    placeholder="e.g., Dr. Alan Turing"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-500 mb-1 uppercase tracking-wider">
                      Assignments
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newSubject.expected_assignments}
                      onChange={(e) =>
                        setNewSubject({
                          ...newSubject,
                          expected_assignments: parseInt(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-900 text-xs font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 mb-1 uppercase tracking-wider">
                      Quizzes
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newSubject.expected_quizzes}
                      onChange={(e) =>
                        setNewSubject({
                          ...newSubject,
                          expected_quizzes: parseInt(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-900 text-xs font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-500 mb-1 uppercase tracking-wider">
                      Projects
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newSubject.expected_projects}
                      onChange={(e) =>
                        setNewSubject({
                          ...newSubject,
                          expected_projects: parseInt(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-900 text-xs font-medium focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-wider">
                    Icon Representation
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {availableIcons.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setNewSubject({ ...newSubject, icon })}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                          newSubject.icon === icon
                            ? "bg-orange-50 border-orange-500 text-orange-600 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 focus:outline-none"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[19px]">
                          {icon}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-2 uppercase tracking-wider">
                    Design Aspect (Accent Color)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {availableColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewSubject({ ...newSubject, color })}
                        className={`w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${
                          newSubject.color === color
                            ? "border-slate-800 scale-110 shadow-sm"
                            : "border-transparent hover:scale-115 ring-2 ring-slate-100"
                        }`}
                        style={{
                          backgroundColor:
                            color === "orange"
                              ? "#f97316"
                              : color === "purple"
                                ? "#a855f7"
                                : color === "blue"
                                  ? "#3b82f6"
                                  : color === "teal"
                                    ? "#14b8a6"
                                    : color === "emerald"
                                      ? "#10b981"
                                      : "#f43f5e",
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsAddModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    Create Board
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
