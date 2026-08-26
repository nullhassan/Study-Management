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
  if (!response.ok) throw new Error(`${options.method ?? 'GET'} ${path}: ${JSON.stringify(body)}`);
  return body;
}

const existingSubjects = await request('/api/subjects');
const existingNames = new Set(existingSubjects.map((subject: any) => subject.name));
const [existingAssignments, existingQuizzes, existingTasks, existingNotes] = await Promise.all([
  request('/api/assignments'),
  request('/api/quizzes'),
  request('/api/tasks'),
  request('/api/notes'),
]);
let created = 0;

for (const [index, [name, professor, color]] of courses.entries()) {
  const visibleName = `Demo ${name}`;
  const subject = existingSubjects.find((item: any) => item.name === visibleName) ?? await request('/api/subjects', {
      method: 'POST',
      body: JSON.stringify({
        name: visibleName,
        professor,
        color,
        icon: 'book',
        expected_assignments: 3,
        expected_quizzes: 2,
        expected_projects: 3,
      }),
    });

  const date = `2026-09-${String(index + 1).padStart(2, '0')}`;
  const records = [
    ...[2, 3].map((part) => ({ type: 'assignment', title: `${visibleName} Assignment ${part}` })),
    ...[2].map((part) => ({ type: 'quiz', title: `${visibleName} Quiz ${part}` })),
    ...[2, 3].map((part) => ({ type: 'task', title: `${visibleName} Study Task ${part}` })),
    { type: 'note', title: `${visibleName} Revision Notes` },
  ];

  for (const record of records) {
    if (record.type === 'assignment' && existingAssignments.some((item: any) => item.title === record.title)) continue;
    if (record.type === 'quiz' && existingQuizzes.some((item: any) => item.title === record.title)) continue;
    if (record.type === 'task' && existingTasks.some((item: any) => item.title === record.title)) continue;
    if (record.type === 'note' && existingNotes.some((item: any) => item.title === record.title)) continue;

    if (record.type === 'assignment') {
      await request('/api/assignments', { method: 'POST', body: JSON.stringify({ title: record.title, description: 'Course assignment', subject_id: subject.id, due_date: `${date}T09:00:00.000Z`, is_required: true }) });
    } else if (record.type === 'quiz') {
      await request('/api/quizzes', { method: 'POST', body: JSON.stringify({ title: record.title, description: 'Course quiz', subject_id: subject.id, start_time: `${date}T11:00:00.000Z`, is_required: true }) });
    } else if (record.type === 'task') {
      await request('/api/tasks', { method: 'POST', body: JSON.stringify({ title: record.title, description: 'Course study task', subject_id: subject.id, due_date: `${date}T13:00:00.000Z`, priority: index % 3 === 0 ? 'High' : 'Medium', is_required: true }) });
    } else {
      await request('/api/notes', { method: 'POST', body: JSON.stringify({ title: record.title, content: 'Course revision notes', subject_id: subject.id, pages: 4 }) });
    }
    created += 1;
  }

  const existingSyllabus = await request(`/api/syllabus/${subject.id}`);
  for (const part of [2, 3, 4]) {
    const topic = `${visibleName} Topic ${part}`;
    if (existingSyllabus.some((item: any) => item.topic === topic)) continue;
    await request('/api/syllabus', { method: 'POST', body: JSON.stringify({ subject_id: subject.id, topic }) });
    created += 1;
  }
}

console.log(`Created ${created} linked academic records across the visible demo subjects.`);