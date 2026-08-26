import React, { useState, useEffect } from "react";
import { formatAppDate, formatAppDateTime } from '../utils/date';
import ConfirmDeleteModal from './common/ConfirmDeleteModal';
import SubjectNavigationTabs from "./common/SubjectNavigationTabs";
import { getSubjectTheme } from '../utils/subjectTheme';
import { Document, Page, pdfjs } from "react-pdf";
import Tasks from "./Tasks";
import Assignments from "./Assignments";
import Quizzes from "./Quizzes";
import Notes from "./Notes";
import Button from "./common/Button";
import { SearchInput } from "./SearchInput";
import Portal from "./common/Portal";
import EmptyState from "./common/EmptyState";
import StatusPill from "./common/StatusPill";
import {
  calculateSubjectProgress,
  isAssignmentCompleted,
  isPendingStatus,
  isQuizCompleted,
  isTaskCompleted,
} from "../utils/academic";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface SubjectDetailProps {
  subjectId: number;
  onBack: () => void;
}

interface Subject {
  id: number;
  name: string;
  professor: string;
  progress: number;
  status: string;
  icon: string;
  color: string;
}

export default function SubjectDetail({
  subjectId,
  onBack,
}: SubjectDetailProps) {
  const [subject, setSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch("/api/subjects")
      .then((res) => res.json())
      .then((data) => {
        const found = data.find((s: Subject) => s.id === subjectId);
        setSubject(found || null);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch subject:", err);
        setLoading(false);
      });

    Promise.all([
      fetch(`/api/notes`).then((r) => r.json()),
      fetch(`/api/assignments`).then((r) => r.json()),
      fetch(`/api/quizzes`).then((r) => r.json()),
      fetch(`/api/tasks`).then((r) => r.json()),
      fetch(`/api/vault/${subjectId}`).then((r) => r.json()),
      fetch(`/api/resources/${subjectId}`).then((r) => r.json()),
    ])
      .then(([notes, assignments, quizzes, tasks, vault, resources]) => {
        setCounts({
          notes: notes.filter((n: any) => n.subject_id === subjectId).length,
          assignments: assignments.filter(
            (a: any) => a.subject_id === subjectId,
          ).length,
          quizzes: quizzes.filter((q: any) => q.subject_id === subjectId)
            .length,
          tasks: tasks.filter(
            (t: any) => t.subject_id === subjectId ,
          ).length,
          vault: vault.length,
          resources: resources.length,
        });
      })
      .catch(console.error);
  }, [subjectId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500">
        Loading subject details...
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="flex items-center justify-center h-full text-red-500">
        Subject not found.
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: "dashboard" },
    { id: "syllabus", label: "Syllabus", icon: "format_list_bulleted" },
    { id: "notes", label: "Notes", icon: "description", count: counts.notes },
    {
      id: "assignments",
      label: "Assignments",
      icon: "assignment",
      count: counts.assignments,
    },
    { id: "quizzes", label: "Quizzes", icon: "quiz", count: counts.quizzes },
    { id: "tasks", label: "Tasks", icon: "task_alt", count: counts.tasks },
    { id: "materials", label: "Study Materials", icon: "folder_open", count: (counts.vault || 0) + (counts.resources || 0) },
  ];

  const theme = getSubjectTheme(subject.color);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 h-full animate-[fadeIn_0.3s_ease-out]">
      <header className="flex flex-col gap-2">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-slate-500 hover:text-slate-900 tracking-tight w-fit transition-colors"
        >
          <span className="material-symbols-outlined text-[14px]">
            arrow_back
          </span>
          <span className="text-xs font-medium uppercase tracking-wider">
            Back
          </span>
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl ${theme.soft} border ${theme.border} flex items-center justify-center ${theme.text} shadow-sm`}>
              <span className="material-symbols-outlined text-xl">
                {subject.icon}
              </span>
            </div>
            <div>
              <h2 className="text-xl lg:text-2xl font-bold text-slate-900 tracking-tight leading-none">
                {subject.name}
              </h2>
              <p className="text-slate-500 text-xs tracking-wide mt-1 font-medium">
                {subject.professor}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1 shadow-sm">
              <div className="flex flex-col">
                <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold leading-none mb-0.5">
                  Progress
                </span>
                <span className="text-slate-900 tracking-tight text-xs font-bold leading-none">
                  {subject.progress}%
                </span>
              </div>
              <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden ml-1">
                <div
                  className={`h-full ${subject.progress >= 100 ? 'bg-emerald-500' : theme.progress}`}
                  style={{ width: `${subject.progress}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 mb-3">
          <span className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Academic Workspace</span>
          <StatusPill label={`${counts.assignments || 0} assignments`} tone="pending" compact />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Assignments</div>
            <div className="mt-1 text-sm font-black text-slate-900">{counts.assignments || 0}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Quizzes</div>
            <div className="mt-1 text-sm font-black text-slate-900">{counts.quizzes || 0}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Tasks</div>
            <div className="mt-1 text-sm font-black text-slate-900">{counts.tasks || 0}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Materials</div>
            <div className="mt-1 text-sm font-black text-slate-900">{(counts.vault || 0) + (counts.resources || 0)}</div>
          </div>
        </div>
      </div>

      <SubjectNavigationTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="flex-1 overflow-y-auto min-h-0 sm:min-h-[400px] pt-2">
        {activeTab === "overview" && <OverviewTab subjectId={subjectId} />}
        {activeTab === "syllabus" && <SyllabusTab subjectId={subjectId} />}
        {activeTab === "tasks" && <Tasks subjectId={subjectId} />}
        {activeTab === "assignments" && <Assignments subjectId={subjectId} />}
        {activeTab === "quizzes" && <Quizzes subjectId={subjectId} />}
        {activeTab === "notes" && <Notes subjectId={subjectId} />}
        {activeTab === "materials" && <MaterialsTab subjectId={subjectId} />}
      </div>
    </div>
  );
}

function OverviewTab({ subjectId }: { subjectId: number }) {
  const [subject, setSubject] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/subjects").then((res) => res.json()),
      fetch("/api/assignments").then((res) => res.json()),
      fetch("/api/quizzes").then((res) => res.json()),
      fetch("/api/tasks").then((res) => res.json()),
    ])
      .then(([subjectsData, assignmentsData, quizzesData, tasksData]) => {
        const currentSubject = subjectsData.find(
          (s: any) => s.id === subjectId,
        );
        setSubject(currentSubject);
        setAssignments(
          assignmentsData.filter((a: any) => a.subject_id === subjectId),
        );
        setQuizzes(quizzesData.filter((q: any) => q.subject_id === subjectId));
        setTasks(
          tasksData.filter(
            (t: any) => t.subject_id === subjectId ,
          ),
        );
        setLoading(false);
      })
      .catch(console.error);
  }, [subjectId]);

  if (loading || !subject)
    return <div className="text-slate-500 p-4">Loading overview...</div>;

  const theme = getSubjectTheme(subject.color);

  // Assignments Logic
  const expectedAssignments = subject.expected_assignments || 0;
  const completedAssignments = assignments.filter((a) => isAssignmentCompleted(a.status)).length;
  const pendingAssignments = assignments.filter((a) => isPendingStatus(a.status, undefined, 'assignment')).length;
  const remainingAssignments = Math.max(0, expectedAssignments - (completedAssignments + pendingAssignments));
  const assignmentProgress = calculateSubjectProgress({ expectedAssignments, completedAssignments });

  // Breakdown for Assignments
  const preMidsAssignmentsDone = assignments.filter(
    (a) =>
      a.term === "Pre-Mids" &&
      (a.status === "Submitted" || a.status === "Graded"),
  ).length;
  const postMidsAssignmentsDone = assignments.filter(
    (a) =>
      a.term === "Post-Mids" &&
      (a.status === "Submitted" || a.status === "Graded"),
  ).length;
  const extraAssignmentsDone = assignments.filter(
    (a) =>
      a.term === "Extra" && (a.status === "Submitted" || a.status === "Graded"),
  ).length;

  // Quizzes Logic
  const expectedQuizzes = subject.expected_quizzes || 0;
  const now = new Date();
  const completedQuizzes = quizzes.filter((q) => isQuizCompleted(q.status) || new Date(q.start_time) < now).length;
  const pendingQuizzes = quizzes.filter((q) => isPendingStatus(q.status, undefined, 'quiz') && new Date(q.start_time) >= now).length;
  const remainingQuizzes = Math.max(0, expectedQuizzes - (completedQuizzes + pendingQuizzes));
  const quizProgress = calculateSubjectProgress({ expectedQuizzes, completedQuizzes });
  const preMidsQuizzesDone = quizzes.filter(
    (q) => q.term === "Pre-Mids" && (isQuizCompleted(q.status) || new Date(q.start_time) < now),
  ).length;
  const postMidsQuizzesDone = quizzes.filter(
    (q) => q.term === "Post-Mids" && (isQuizCompleted(q.status) || new Date(q.start_time) < now),
  ).length;
  const extraQuizzesDone = quizzes.filter(
    (q) => q.term === "Extra" && (isQuizCompleted(q.status) || new Date(q.start_time) < now),
  ).length;

  // Projects Logic
  const expectedProjects = subject.expected_projects || 0;
  const completedProjects = tasks.filter((t) => isTaskCompleted(t.status, t.status === 'Completed')).length;
  const pendingProjects = tasks.filter((t) => isPendingStatus(t.status, t.status === 'Completed', 'task')).length;
  const remainingProjects = Math.max(0, expectedProjects - (completedProjects + pendingProjects));
  const projectProgress = calculateSubjectProgress({ expectedProjects, completedProjects });

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6 h-full text-left animate-[fadeIn_0.5s_ease-out]">
      <header className="flex flex-col gap-1 border-b border-slate-200 pb-3 pt-1.5 flex-shrink-0">
        <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">
          Overview
        </h1>
        <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed">
          Course summary and current progress metrics.
        </p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pb-6">
      {/* Assignments Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-slate-900 tracking-tight font-bold flex items-center gap-1.5 text-sm">
            <span className={`material-symbols-outlined ${theme.text} text-[18px]`}>
              assignment
            </span>
            Assignments
          </h3>
          <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200 shadow-sm">
            Total: {expectedAssignments}
          </span>
        </div>

        <div className="space-y-2.5 flex-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Completed
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {completedAssignments}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              Pending
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {pendingAssignments}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              Remaining
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {remainingAssignments}
            </span>
          </div>

          {/* Breakdown Section */}
          <div className="mt-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Term Breakdown
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Pre-Mids</span>
              <span className="text-slate-900 tracking-tight font-semibold">
                {preMidsAssignmentsDone} Done
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Post-Mids</span>
              <span className="text-slate-900 tracking-tight font-semibold">
                {postMidsAssignmentsDone} Done
              </span>
            </div>
            {extraAssignmentsDone > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-orange-600 font-medium">
                  Extra / Bonus
                </span>
                <span className="text-orange-600 font-bold">
                  {extraAssignmentsDone} Done
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
            <span>Progress</span>
            <span>{Math.round(assignmentProgress)}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${assignmentProgress >= 100 ? 'bg-emerald-500' : theme.progress} rounded-full transition-all duration-500`}
              style={{ width: `${assignmentProgress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Quizzes Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-slate-900 tracking-tight font-bold flex items-center gap-1.5 text-sm">
            <span className={`material-symbols-outlined ${theme.text} text-[18px]`}>
              quiz
            </span>
            Quizzes
          </h3>
          <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200 shadow-sm">
            Total: {expectedQuizzes}
          </span>
        </div>

        <div className="space-y-2.5 flex-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Completed
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {completedQuizzes}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              Pending
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {pendingQuizzes}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              Remaining
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {remainingQuizzes}
            </span>
          </div>

          {/* Breakdown Section */}
          <div className="mt-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Term Breakdown
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Pre-Mids</span>
              <span className="text-slate-900 tracking-tight font-semibold">
                {preMidsQuizzesDone} Done
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Post-Mids</span>
              <span className="text-slate-900 tracking-tight font-semibold">
                {postMidsQuizzesDone} Done
              </span>
            </div>
            {extraQuizzesDone > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-purple-600 font-medium">
                  Extra / Bonus
                </span>
                <span className="text-purple-600 font-bold">
                  {extraQuizzesDone} Done
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
            <span>Progress</span>
            <span>{Math.round(quizProgress)}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${quizProgress >= 100 ? 'bg-emerald-500' : theme.progress} rounded-full transition-all duration-500`}
              style={{ width: `${quizProgress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Projects Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-slate-900 tracking-tight font-bold flex items-center gap-1.5 text-sm">
            <span className={`material-symbols-outlined ${theme.text} text-[18px]`}>
              rocket_launch
            </span>
            Projects
          </h3>
          <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200 shadow-sm">
            Total: {expectedProjects}
          </span>
        </div>

        <div className="space-y-2.5 flex-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Completed
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {completedProjects}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              Pending
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {pendingProjects}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
              Remaining
            </span>
            <span className="text-slate-900 tracking-tight font-semibold">
              {remainingProjects}
            </span>
          </div>

          {/* Breakdown Section */}
          <div className="mt-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Standard Breakdown
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Final Project (1)</span>
              <span className="text-slate-900 tracking-tight font-semibold">
                {completedProjects > 0 ? "1 / 1 Done" : "0 / 1 Done"}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Presentation</span>
              <span className="text-slate-900 tracking-tight font-semibold">
                Included
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
            <span>Progress</span>
            <span>{Math.round(projectProgress)}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${projectProgress >= 100 ? 'bg-emerald-500' : theme.progress} rounded-full transition-all duration-500`}
              style={{ width: `${projectProgress}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

function SyllabusTab({ subjectId }: { subjectId: number }) {
  const [topics, setTopics] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/syllabus/${subjectId}`)
      .then((res) => res.json())
      .then((data) => setTopics(data))
      .catch(console.error);
  }, [subjectId]);

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    try {
      const res = await fetch("/api/syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject_id: subjectId, topic: newTopic }),
      });
      if (res.ok) {
        const added = await res.json();
        setTopics([...topics, added]);
        setNewTopic("");
        setIsAddModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggle = async (id: number, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/syllabus/${id}/toggle`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: !currentStatus }),
      });
      if (res.ok) {
        setTopics(
          topics.map((t) =>
            t.id === id ? { ...t, is_completed: !currentStatus ? 1 : 0 } : t,
          ),
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (topicToDelete === null) return;
    const id = topicToDelete;
    try {
      const res = await fetch(`/api/syllabus/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTopics(topics.filter((t) => t.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [topicToDelete, setTopicToDelete] = useState<number | null>(null);

  const filteredTopics = topics.filter((t) => {
    if (filter === 'Completed' && !t.is_completed) return false;
    if (filter === 'Pending' && t.is_completed) return false;
    return t.topic.toLowerCase().includes(searchQuery.toLowerCase());
  });
  
  const completedCount = topics.filter((t) => t.is_completed).length;
  const pendingCount = topics.length - completedCount;
  const progress =
    topics.length > 0 ? Math.round((completedCount / topics.length) * 100) : 0;

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6 h-full text-left animate-[fadeIn_0.5s_ease-out]">
      <header className="flex flex-col gap-1 border-b border-slate-200 pb-3 pt-1.5 flex-shrink-0">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              Syllabus
            </h1>
            <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed">
              Track course topics, monitor progress, and manage your study schedule.
            </p>
          </div>
          <div className="flex flex-col items-end pt-1">
            <span className="text-xs font-black tracking-widest text-slate-400 uppercase mb-0.5">Progress</span>
            <div className="flex items-center gap-2">
              <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                <div 
                  className="h-full bg-gradient-to-r from-orange-400 to-orange-500 rounded-full transition-all duration-500" 
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold text-slate-700">{progress}%</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 w-full max-w-xl">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search syllabus..."
            wrapperClassName="w-full flex-1"
          />
          <Button 
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Topic
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 text-left">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar whitespace-nowrap w-full">
          <button 
            type="button"
            onClick={() => setFilter('All')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 ${
              filter === 'All' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'All' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">dataset</span>
            All
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${filter === 'All' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'}`} style={filter === 'All' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}>
              {topics.length}
            </span>
          </button>

          <button 
            type="button"
            onClick={() => setFilter('Pending')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 ${
              filter === 'Pending' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'Pending' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">schedule</span>
            Pending
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${filter === 'Pending' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'}`} style={filter === 'Pending' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}>
              {pendingCount}
            </span>
          </button>

          <button 
            type="button"
            onClick={() => setFilter('Completed')}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 ${
              filter === 'Completed' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }`}
            style={filter === 'Completed' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">check_circle</span>
            Completed
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${filter === 'Completed' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'}`} style={filter === 'Completed' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}>
              {completedCount}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {filteredTopics.length > 0 ? (
          filteredTopics.map((topic) => (
          <div
            key={topic.id}
            className={`bg-white border text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-default shadow-sm hover-lift relative transition-all duration-300 ${topic.is_completed ? "border-slate-100 bg-slate-50/50" : "border-slate-200 hover:border-orange-200/80"}`}
          >
            {/* Left Side: Status Icon Container & Details */}
            <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
              <button
                onClick={() => handleToggle(topic.id, topic.is_completed === 1)}
                className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center transition-all ${
                  topic.is_completed
                    ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                    : "bg-slate-50 border-slate-200 hover:border-orange-400 hover:bg-orange-50 text-transparent"
                } shrink-0`}
              >
                <span className="material-symbols-outlined text-[18px] sm:text-[22px]">
                  check
                </span>
              </button>

              <div className="flex-1 min-w-0 pt-0.5 sm:pt-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
                  <span
                    className={`text-[14px] sm:text-[15px] font-black leading-snug tracking-tight text-slate-900 transition-colors ${topic.is_completed ? "line-through text-slate-400" : ""}`}
                  >
                    {topic.topic}
                  </span>
                </div>
                <p className="text-xs sm:text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Syllabus Topic
                </p>
              </div>
            </div>

            {/* Right Side Info & Controls */}
            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 lg:w-auto w-full font-sans">
              <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
                <div className="flex flex-col gap-0.5 font-semibold text-xs sm:text-xs text-slate-500/90">
                  {topic.is_completed ? (
                    <span className="flex items-center gap-1.5 text-emerald-600 font-bold whitespace-nowrap">
                      <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">done_all</span>
                      Completed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-slate-400">
                      <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">schedule</span>
                      Pending Review
                    </span>
                  )}
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-slate-400">
                    <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">history_edu</span>
                    Topic material
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-auto lg:ml-0">
                <button
                  onClick={() => handleToggle(topic.id, topic.is_completed === 1)}
                  className={`h-7.5 px-3.5 border font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs ${topic.is_completed ? "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500" : "border-emerald-500 hover:bg-emerald-50 text-emerald-600 bg-white"}`}
                >
                  {topic.is_completed ? "Mark Pending" : "Mark Done"}
                </button>
                <div className="relative shrink-0">
                  <button
                    onClick={() => setTopicToDelete(topic.id)}
                    className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-100 active:scale-95 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg sm:text-xl block">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))
        ) : (
          <EmptyState
            icon="format_list_bulleted"
            title="No syllabus topics found"
            description="You don't have any topics in your syllabus yet. Add topics to track your progress through the course material."
            actionLabel="Add Topic"
            onAction={() => setIsAddModalOpen(true)}
          />
        )}
      </div>

      {isAddModalOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-[scaleIn_0.15s_ease-out]">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-lg font-black text-slate-900 tracking-tight">Add Syllabus Topic</h2>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors"
                >
                  <span className="material-symbols-outlined text-xl block">close</span>
                </button>
              </div>
              <form onSubmit={handleAddTopic} className="p-6 overflow-y-auto">
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Topic Name</label>
                    <input 
                      type="text" 
                      value={newTopic} 
                      onChange={(e) => setNewTopic(e.target.value)} 
                      required
                      placeholder="e.g. Introduction to React"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-[13px] text-slate-900 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
                    />
                  </div>
                </div>
                
                <div className="mt-8 flex items-center justify-end gap-3 pt-5 border-t border-slate-100">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setIsAddModalOpen(false)}
                    className="text-slate-600 hover:text-slate-900 font-bold"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    variant="primary"
                    className="!text-white font-bold tracking-wide px-6"
                  >
                    Add Topic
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


function MaterialsTab({ subjectId }: { subjectId: number }) {
  const [items, setItems] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [filter, setFilter] = useState<'All' | 'Documents' | 'Images' | 'Links' | 'Videos'>('All');
  
  // Vault state
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  // Resource state
  const [newResource, setNewResource] = useState({ title: "", url: "" });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [resourceToDelete, setResourceToDelete] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/vault/${subjectId}`)
      .then((res) => res.json())
      .then((data) => setItems(data))
      .catch(console.error);
      
    fetch(`/api/resources/${subjectId}`)
      .then((res) => res.json())
      .then((data) => setResources(data))
      .catch(console.error);
  }, [subjectId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append("subject_id", subjectId.toString());
    formData.append("title", file.name);
    formData.append("file", file);
    try {
      const res = await fetch("/api/vault", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const newItem = await res.json();
        setItems([newItem, ...items]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    try {
      await fetch(`/api/vault/${itemToDelete}`, { method: "DELETE" });
      setItems(items.filter((i) => i.id !== itemToDelete));
    } catch (err) {
      console.error(err);
    } finally {
      setItemToDelete(null);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResource.title || !newResource.url) return;
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject_id: subjectId, ...newResource }),
      });
      if (res.ok) {
        const added = await res.json();
        setResources([...resources, added]);
        setNewResource({ title: "", url: "" });
        setIsAddModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteResource = async () => {
    if (!resourceToDelete) return;
    try {
      await fetch(`/api/resources/${resourceToDelete}`, { method: "DELETE" });
      setResources(resources.filter((r) => r.id !== resourceToDelete));
    } catch (err) {
      console.error(err);
    } finally {
      setResourceToDelete(null);
    }
  };

  // Combine items and resources
  const combinedMaterials = [
    ...items.map(item => ({ ...item, _type: 'file', date: item.created_at || new Date().toISOString() })),
    ...resources.map(res => ({ ...res, _type: 'link', date: res.created_at || new Date().toISOString() }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredMaterials = combinedMaterials.filter(mat => {
    const matchesSearch = mat.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (mat._type === 'link' && mat.url?.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchesSearch) return false;
    
    if (filter === 'All') return true;
    if (filter === 'Documents') return mat._type === 'file' && (mat.file_type?.includes('pdf') || mat.file_type?.includes('document'));
    if (filter === 'Images') return mat._type === 'file' && mat.file_type?.includes('image');
    if (filter === 'Links') return mat._type === 'link' && (!mat.url?.includes('youtube.com') && !mat.url?.includes('youtu.be'));
    if (filter === 'Videos') return mat._type === 'link' && (mat.url?.includes('youtube.com') || mat.url?.includes('youtu.be'));
    
    return true;
  });

  return (
    <div className="animate-[fadeIn_0.25s_ease-out] flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-slate-400 text-[18px] group-focus-within:text-orange-500 transition-colors">
              search
            </span>
          </div>
          <input
            type="text"
            placeholder="Search materials..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-slate-200 rounded-full text-[14px] focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all bg-white hover:border-slate-300 shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUpload}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">{isUploading ? "sync" : "upload"}</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            {isUploading ? "Uploading..." : "Upload File"}
          </Button>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add_link</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Link
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 text-left">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar whitespace-nowrap w-full">
          {['All', 'Documents', 'Images', 'Links', 'Videos'].map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f as any)}
              className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 ${
                filter === f
                  ? 'text-white border-transparent shadow-md shadow-orange-500/10'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
              }`}
              style={filter === f ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[17px]">
                {f === 'All' ? 'dataset' : f === 'Documents' ? 'description' : f === 'Images' ? 'image' : f === 'Links' ? 'link' : 'smart_display'}
              </span>
              {f}
              {f === 'All' && (
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 ${filter === 'All' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-500'}`} style={filter === 'All' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}>
                  {combinedMaterials.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {filteredMaterials.length > 0 ? (
          filteredMaterials.map((mat) => (
            <div
              key={`${mat._type}-${mat.id}`}
              className="bg-white border text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-default shadow-sm hover-lift relative hover:border-orange-200/80 transition-all duration-300 border-slate-200"
            >
              <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
                <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center shadow-sm shrink-0 transition-transform duration-300 group-hover:scale-105 ${mat._type === 'file' ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-orange-100 bg-orange-50/60 text-orange-600'}`}>
                  <span className="material-symbols-outlined text-[16px] sm:text-[20px] block">
                    {mat._type === 'file' 
                      ? (mat.file_type?.includes("pdf") ? "picture_as_pdf" : mat.file_type?.includes("image") ? "image" : "insert_drive_file")
                      : "link"
                    }
                  </span>
                </div>
                <div className="flex-1 min-w-0 pt-0.5 sm:pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
                    <h4
                      className={`text-[14px] sm:text-[15px] font-black leading-snug tracking-tight text-slate-900 transition-colors duration-200 truncate ${mat._type === 'link' ? 'group-hover:text-orange-600' : 'group-hover:text-orange-500'}`}
                      title={mat.title}
                    >
                      {mat.title}
                    </h4>
                  </div>
                  {mat._type === 'file' ? (
                    <p className="text-xs sm:text-xs font-semibold leading-relaxed text-slate-400 uppercase tracking-wider line-clamp-1">
                      {mat.file_type || "File"}
                    </p>
                  ) : (
                    <a
                      href={mat.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs sm:text-xs font-semibold leading-relaxed text-slate-400 hover:text-orange-600 hover:underline truncate block line-clamp-1"
                    >
                      {mat.url}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 lg:w-auto w-full font-sans">
                <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
                  <div className="flex flex-col gap-0.5 font-semibold text-xs sm:text-xs text-slate-500/90">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="material-symbols-outlined text-[12px] sm:text-[13px] block text-slate-400">calendar_today</span>
                      Added {formatAppDate(mat.date)}
                    </span>
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-slate-400">
                      <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">
                        {mat._type === 'file' ? 'sd_storage' : 'link'}
                      </span>
                      {mat._type === 'file' ? 'Archived' : 'External Link'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-auto lg:ml-0">
                  <a
                    href={mat._type === 'file' ? mat.file_url : mat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-7.5 px-3.5 flex items-center justify-center border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
                  >
                    {mat._type === 'file' ? 'Download' : 'Open Link'}
                  </a>
                  <div className="relative shrink-0">
                    <button
                      onClick={() => mat._type === 'file' ? setItemToDelete(mat.id) : setResourceToDelete(mat.id)}
                      className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-100 active:scale-95 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg sm:text-xl block">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            icon="folder_open"
            title="Materials is empty"
            description="Upload past papers, documents, or add important links like Zoom meetings."
            actionLabel="Add Link"
            onAction={() => setIsAddModalOpen(true)}
          />
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={itemToDelete !== null}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDeleteItem}
        title="Delete File"
        message="Are you sure you want to delete this file? This action cannot be undone."
      />

      <ConfirmDeleteModal
        isOpen={resourceToDelete !== null}
        onClose={() => setResourceToDelete(null)}
        onConfirm={handleDeleteResource}
        title="Delete Resource"
        message="Are you sure you want to delete this link? This action cannot be undone."
      />

      {isAddModalOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-[scaleIn_0.15s_ease-out]">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-lg font-black text-slate-900 tracking-tight">Add Resource Link</h2>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors"
                >
                  <span className="material-symbols-outlined text-xl block">close</span>
                </button>
              </div>
              
              <form onSubmit={handleAddResource} className="p-6 overflow-y-auto">
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Resource Title</label>
                    <input 
                      type="text" 
                      value={newResource.title}
                      onChange={(e) => setNewResource({...newResource, title: e.target.value})}
                      required
                      placeholder="e.g. Zoom Link"
                      className="w-full p-3 border-2 border-slate-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none"
                    />
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">URL</label>
                    <input 
                      type="url" 
                      value={newResource.url}
                      onChange={(e) => setNewResource({...newResource, url: e.target.value})}
                      required
                      placeholder="https://..."
                      className="w-full p-3 border-2 border-slate-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 mt-6 border-t border-slate-100">
                  <Button 
                    type="button" 
                    variant="secondary"
                    onClick={() => setIsAddModalOpen(false)}
                    className="!px-6"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    className="!px-6"
                  >
                    Add Link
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
