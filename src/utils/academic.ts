export type TaskStatus = 'Pending' | 'Completed';
export type AssignmentStatus = 'Pending' | 'Submitted' | 'Completed';
export type QuizStatus = 'Pending' | 'Completed';

const normalizeString = (value: string | null | undefined) => String(value ?? '').trim();

export function normalizeTaskStatus(
  status?: string | null,
  completed?: boolean | number | string | null,
): TaskStatus {
  const statusValue = normalizeString(status).toLowerCase();
  const completedValue = completed === true || completed === 1 || completed === '1' || completed === 'true';

  if (statusValue === 'completed' || statusValue === 'done' || statusValue === 'finished') return 'Completed';
  if (statusValue === 'submitted' || statusValue === 'graded') return 'Completed';
  if (completedValue) return 'Completed';
  return 'Pending';
}

export function normalizeAssignmentStatus(status?: string | null): AssignmentStatus {
  const value = normalizeString(status).toLowerCase();

  if (value === 'submitted') return 'Submitted';
  if (value === 'completed' || value === 'graded' || value === 'done' || value === 'finished') return 'Completed';
  return 'Pending';
}

export function normalizeQuizStatus(status?: string | null): QuizStatus {
  const value = normalizeString(status).toLowerCase();

  if (value === 'completed' || value === 'submitted' || value === 'graded' || value === 'done' || value === 'finished') return 'Completed';
  return 'Pending';
}

export function isTaskComplete(status?: string | null, completed?: boolean | number | string | null): boolean {
  return normalizeTaskStatus(status, completed) === 'Completed';
}

export function isTaskCompleted(status?: string | null, completed?: boolean | number | string | null): boolean {
  return isTaskComplete(status, completed);
}

export function isAssignmentComplete(status?: string | null): boolean {
  return normalizeAssignmentStatus(status) !== 'Pending';
}

export function isAssignmentCompleted(status?: string | null): boolean {
  return normalizeAssignmentStatus(status) === 'Completed';
}

export function isAssignmentSubmitted(status?: string | null): boolean {
  return normalizeAssignmentStatus(status) === 'Submitted';
}

export function isQuizComplete(status?: string | null): boolean {
  return normalizeQuizStatus(status) === 'Completed';
}

export function isQuizCompleted(status?: string | null): boolean {
  return isQuizComplete(status);
}

export function isPendingStatus(
  status?: string | null,
  completed?: boolean | number | string | null,
  type: 'task' | 'assignment' | 'quiz' = 'task',
): boolean {
  if (type === 'assignment') return normalizeAssignmentStatus(status) === 'Pending';
  if (type === 'quiz') return normalizeQuizStatus(status) === 'Pending';
  return normalizeTaskStatus(status, completed) === 'Pending';
}

export function getAcademicDueDate(item?: { due_date?: string | null; start_time?: string | null; deadline?: string | null }): Date | null {
  const value = item?.due_date ?? item?.start_time ?? item?.deadline;

  if (!value) return null;

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isAcademicItemOverdue(
  item?: { due_date?: string | null; start_time?: string | null; deadline?: string | null; status?: string | null },
  statusValue?: string | null,
): boolean {
  const dueDate = getAcademicDueDate(item);
  if (!dueDate) return false;

  const normalizedStatus = normalizeAssignmentStatus(statusValue ?? item?.status ?? 'Pending');
  if (normalizedStatus === 'Completed') return false;

  return dueDate < new Date(new Date().setHours(0, 0, 0, 0));
}

export function getAcademicUrgencyBucket(
  item?: { due_date?: string | null; start_time?: string | null; deadline?: string | null; status?: string | null },
  statusValue?: string | null,
): 'overdue' | 'due-today' | 'due-soon' | 'upcoming' {
  const dueDate = getAcademicDueDate(item);
  if (!dueDate) return 'upcoming';

  const normalizedStatus = normalizeAssignmentStatus(statusValue ?? item?.status ?? 'Pending');
  if (normalizedStatus === 'Completed') return 'upcoming';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  if (dueDate < startOfToday) return 'overdue';
  if (dueDate >= startOfToday && dueDate <= endOfToday) return 'due-today';
  if (dueDate <= threeDaysLater) return 'due-soon';
  return 'upcoming';
}

export function sortAcademicItemsByUrgency<T extends { due_date?: string | null; start_time?: string | null; deadline?: string | null; status?: string | null }>(items: T[]) {
  return [...items].sort((a, b) => {
    const urgencyOrder = { overdue: 0, 'due-today': 1, 'due-soon': 2, upcoming: 3 };
    const aBucket = getAcademicUrgencyBucket(a, a.status);
    const bBucket = getAcademicUrgencyBucket(b, b.status);

    const bucketDiff = urgencyOrder[aBucket] - urgencyOrder[bBucket];
    if (bucketDiff !== 0) return bucketDiff;

    const aDate = getAcademicDueDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const bDate = getAcademicDueDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return aDate - bDate;
  });
}

export function calculateSubjectProgress({
  expectedAssignments = 0,
  expectedQuizzes = 0,
  expectedProjects = 0,
  completedAssignments = 0,
  completedQuizzes = 0,
  completedProjects = 0,
}: {
  expectedAssignments?: number;
  expectedQuizzes?: number;
  expectedProjects?: number;
  completedAssignments?: number;
  completedQuizzes?: number;
  completedProjects?: number;
}) {
  const totalExpected = expectedAssignments + expectedQuizzes + expectedProjects;
  const totalCompleted = completedAssignments + completedQuizzes + completedProjects;

  if (totalExpected <= 0) return 0;
  return Math.min(100, Math.round((totalCompleted / totalExpected) * 100));
}
