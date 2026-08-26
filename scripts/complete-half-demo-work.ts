import db from '../src/db/index.js';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://localhost:3000';

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'content-type': 'application/json', ...options.headers },
    ...options,
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`${options.method ?? 'GET'} ${path}: ${JSON.stringify(body)}`);
  return body;
}

const [subjects, assignments, quizzes, tasks] = await Promise.all([
  request('/api/subjects'),
  request('/api/assignments'),
  request('/api/quizzes'),
  request('/api/tasks'),
]);

let updated = 0;

for (const subject of subjects.filter((item: any) => item.name.startsWith('Demo '))) {
  db.prepare('UPDATE subjects SET expected_assignments = 3, expected_quizzes = 2, expected_projects = 3 WHERE id = ?').run(subject.id);
  const subjectAssignments = assignments
    .filter((item: any) => item.subject_id === subject.id && item.title.startsWith('Demo '))
    .sort((left: any, right: any) => left.id - right.id);
  const subjectQuizzes = quizzes
    .filter((item: any) => item.subject_id === subject.id && item.title.startsWith('Demo '))
    .sort((left: any, right: any) => left.id - right.id);
  const subjectTasks = tasks
    .filter((item: any) => item.subject_id === subject.id && item.title.startsWith('Demo '))
    .sort((left: any, right: any) => left.id - right.id);

  for (const assignment of subjectAssignments.slice(0, Math.floor(subjectAssignments.length / 2))) {
    if (assignment.status === 'Pending') {
      await request(`/api/assignments/${assignment.id}/status`, { method: 'PUT', body: JSON.stringify({ status: 'Submitted' }) });
      updated += 1;
    }
  }
  for (const quiz of subjectQuizzes.slice(0, Math.floor(subjectQuizzes.length / 2))) {
    if (quiz.status !== 'Completed') {
      await request(`/api/quizzes/${quiz.id}/status`, { method: 'PUT', body: JSON.stringify({ status: 'Completed' }) });
      updated += 1;
    }
  }
  for (const task of subjectTasks.slice(0, Math.floor(subjectTasks.length / 2))) {
    if (task.status !== 'Completed') {
      await request(`/api/tasks/${task.id}/complete`, { method: 'PUT', body: JSON.stringify({ completed: true }) });
      updated += 1;
    }
  }
}

console.log(`Updated ${updated} demo records: half of each subject's assignments, quizzes, and tasks are now complete.`);