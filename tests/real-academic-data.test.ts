import test from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://localhost:3000';

const courses = [
  ['Data Structures', 'Dr. Ahmed Khan', 'blue'],
  ['Database Systems', 'Dr. Sara Malik', 'teal'],
  ['Operating Systems', 'Dr. Hamza Ali', 'purple'],
  ['Software Engineering', 'Dr. Ayesha Noor', 'rose'],
  ['Computer Networks', 'Dr. Bilal Shah', 'cyan'],
  ['Web Engineering', 'Dr. Hina Raza', 'orange'],
  ['Artificial Intelligence', 'Dr. Omar Farooq', 'emerald'],
  ['Linear Algebra', 'Dr. Nadia Iqbal', 'blue'],
  ['Probability and Statistics', 'Dr. Usman Tariq', 'teal'],
  ['Technical Writing', 'Ms. Mehwish Aslam', 'purple'],
  ['Computer Architecture', 'Dr. Faisal Qureshi', 'rose'],
  ['Information Security', 'Dr. Zainab Hassan', 'cyan'],
] as const;

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'content-type': 'application/json', ...options.headers },
    ...options,
  });
  const body = await response.json();
  assert.equal(response.ok, true, `${options.method ?? 'GET'} ${path} failed: ${JSON.stringify(body)}`);
  return body;
}

test('real academic workflow supports 12 subjects and linked records', async (t) => {
  const health = await request('/api/health');
  assert.equal(health.status, 'ok');

  const subjectIds: number[] = [];

  try {
    for (const [index, [name, professor, color]] of courses.entries()) {
      const subject = await request('/api/subjects', {
        method: 'POST',
        body: JSON.stringify({
          name: `QA ${name}`,
          professor,
          color,
          icon: 'book',
          expected_assignments: 1,
          expected_quizzes: 1,
          expected_projects: 1,
        }),
      });
      subjectIds.push(subject.id);

      await request('/api/assignments', {
        method: 'POST',
        body: JSON.stringify({
          title: `QA ${name} Assignment`,
          description: 'Real workflow integration record',
          subject_id: subject.id,
          due_date: `2026-09-${String(index + 1).padStart(2, '0')}T09:00:00.000Z`,
          is_required: true,
        }),
      });
      await request('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: `QA ${name} Quiz`,
          description: 'Real workflow integration record',
          subject_id: subject.id,
          start_time: `2026-09-${String(index + 1).padStart(2, '0')}T11:00:00.000Z`,
          is_required: true,
        }),
      });
      await request('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: `QA ${name} Study Task`,
          description: 'Real workflow integration record',
          subject_id: subject.id,
          due_date: `2026-09-${String(index + 1).padStart(2, '0')}T13:00:00.000Z`,
          priority: index % 3 === 0 ? 'High' : 'Medium',
          is_required: true,
        }),
      });
      await request('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          title: `QA ${name} Lecture Notes`,
          content: 'Real workflow integration record',
          subject_id: subject.id,
          pages: 3,
        }),
      });
      await request('/api/syllabus', {
        method: 'POST',
        body: JSON.stringify({ subject_id: subject.id, topic: `QA ${name} Core Topic` }),
      });
    }

    const [subjects, assignments, quizzes, tasks, notes] = await Promise.all([
      request('/api/subjects'),
      request('/api/assignments'),
      request('/api/quizzes'),
      request('/api/tasks'),
      request('/api/notes'),
    ]);

    const qaSubjects = subjects.filter((subject: any) => subject.name.startsWith('QA '));
    assert.equal(qaSubjects.length, courses.length);
    assert.equal(assignments.filter((item: any) => item.title.startsWith('QA ')).length, courses.length);
    assert.equal(quizzes.filter((item: any) => item.title.startsWith('QA ')).length, courses.length);
    assert.equal(tasks.filter((item: any) => item.title.startsWith('QA ')).length, courses.length);
    assert.equal(notes.filter((item: any) => item.title.startsWith('QA ')).length, courses.length);

    for (const subject of qaSubjects) {
      assert.equal(subject.completed_assignments, 0);
      assert.equal(subject.completed_quizzes, 0);
      assert.equal(subject.completed_projects, 0);
      assert.equal(subject.progress, 0);
    }

    const firstSubjectId = subjectIds[0];
    const firstAssignment = assignments.find((item: any) => item.subject_id === firstSubjectId);
    const firstQuiz = quizzes.find((item: any) => item.subject_id === firstSubjectId);
    const firstTask = tasks.find((item: any) => item.subject_id === firstSubjectId);
    assert.ok(firstAssignment && firstQuiz && firstTask);

    await request(`/api/assignments/${firstAssignment.id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Submitted' }),
    });
    await request(`/api/quizzes/${firstQuiz.id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Completed' }),
    });
    await request(`/api/tasks/${firstTask.id}/complete`, {
      method: 'PUT',
      body: JSON.stringify({ completed: true }),
    });

    const updatedSubject = (await request('/api/subjects')).find((subject: any) => subject.id === firstSubjectId);
    assert.equal(updatedSubject.completed_assignments, 1);
    assert.equal(updatedSubject.completed_quizzes, 1);
    assert.equal(updatedSubject.completed_projects, 1);
    assert.equal(updatedSubject.progress, 100);
  } finally {
    for (const subjectId of subjectIds) {
      const response = await fetch(`${baseUrl}/api/subjects/${subjectId}`, { method: 'DELETE' });
      assert.equal(response.ok, true, `Failed to clean up subject ${subjectId}`);
    }
  }

  t.diagnostic(`Created and verified ${courses.length} subjects with assignments, quizzes, tasks, notes, and syllabus topics.`);
});