export type DashboardItemType = 'assignment' | 'quiz' | 'task' | 'subject' | 'general';

export interface DashboardItemTarget {
  tab: 'dashboard' | 'subjects' | 'assignments' | 'quizzes' | 'tasks' | 'subject_detail';
  subjectId?: number;
}

export function resolveDashboardItemTarget(item: { type?: DashboardItemType; subject_id?: number | null; id?: number | null }): DashboardItemTarget {
  const type = item.type ?? 'general';
  const subjectId = typeof item.subject_id === 'number' ? item.subject_id : undefined;

  switch (type) {
    case 'assignment':
      return { tab: 'assignments', subjectId };
    case 'quiz':
      return { tab: 'quizzes', subjectId };
    case 'task':
      return { tab: 'tasks', subjectId };
    case 'subject':
      return { tab: 'subject_detail', subjectId };
    default:
      return { tab: 'subjects' };
  }
}
