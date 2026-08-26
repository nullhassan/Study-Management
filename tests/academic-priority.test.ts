import test from 'node:test';
import assert from 'node:assert/strict';
import { getAcademicDueDate, isAcademicItemOverdue, normalizeAssignmentStatus, normalizeQuizStatus, normalizeTaskStatus } from '../src/utils/academic.ts';

test('due date helper reads the practical date field', () => {
  const due = getAcademicDueDate({ due_date: '2026-08-30T10:00:00.000Z' });
  assert.ok(due instanceof Date);
  assert.equal(due?.getUTCFullYear(), 2026);
});

test('completed assignment status is not overdue', () => {
  assert.equal(isAcademicItemOverdue({ due_date: '2020-01-01T00:00:00.000Z', status: 'Completed' }, 'Completed'), false);
});

test('pending assignment without date is not overdue', () => {
  assert.equal(isAcademicItemOverdue({ status: 'Pending' }, 'Pending'), false);
});

test('status normalization stays consistent across assignment, quiz and task values', () => {
  assert.equal(normalizeAssignmentStatus('Submitted'), 'Submitted');
  assert.equal(normalizeQuizStatus('Submitted'), 'Completed');
  assert.equal(normalizeTaskStatus('finished', false), 'Completed');
});
