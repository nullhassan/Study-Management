import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDashboardItemTarget } from '../src/utils/dashboard.ts';

test('assignment queue items route to assignments tab', () => {
  assert.deepEqual(resolveDashboardItemTarget({ type: 'assignment', subject_id: 4 }), { tab: 'assignments', subjectId: 4 });
});

test('quiz queue items route to quizzes tab', () => {
  assert.deepEqual(resolveDashboardItemTarget({ type: 'quiz', subject_id: 2 }), { tab: 'quizzes', subjectId: 2 });
});

test('task queue items route to tasks tab', () => {
  assert.deepEqual(resolveDashboardItemTarget({ type: 'task', subject_id: 7 }), { tab: 'tasks', subjectId: 7 });
});

test('subject items route to the subject detail view when a subject is known', () => {
  assert.deepEqual(resolveDashboardItemTarget({ type: 'subject', subject_id: 9 }), { tab: 'subject_detail', subjectId: 9 });
});

test('unknown items fall back to subjects tab', () => {
  assert.deepEqual(resolveDashboardItemTarget({ type: 'general' }), { tab: 'subjects' });
});
