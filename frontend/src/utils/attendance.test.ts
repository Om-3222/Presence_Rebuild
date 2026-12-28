import test from 'node:test';
import assert from 'node:assert/strict';
import type { AttendanceSession, Subject } from '../types';
import {
  buildRecordsCsv,
  buildSessionRosterCsv,
  computeAttendancePct,
  computeAverageAttendance,
  computeDraftCounts,
  filterSessions,
  generateJoinCode,
  validateJoinCode,
  validatePhotoBatch,
  validateSubjectForm,
} from './attendance';

const TEST_SUBJECTS: Subject[] = [
  {
    id: '1',
    name: 'Algorithms & Data Structures',
    code: 'CS-204',
    section: 'Section A',
    joinCode: 'CS-204',
    teacherName: 'teacher01',
    enrolledCount: 2,
    avgAttendance: 0,
    roster: [],
  },
  {
    id: '2',
    name: 'Discrete Mathematics',
    code: 'CS-105',
    section: 'Section A',
    joinCode: 'CS-105',
    teacherName: 'teacher01',
    enrolledCount: 0,
    avgAttendance: 0,
    roster: [],
  },
];

const TEST_SESSIONS: AttendanceSession[] = [
  {
    id: 'ses-1',
    subjectId: '1',
    subjectCode: 'CS-204',
    subjectName: 'Algorithms & Data Structures',
    section: 'Section A',
    dateLabel: '22 Dec 2026',
    isoDate: '2026-12-22',
    timeRange: '09:30 – 10:25',
    presentCount: 29,
    absentCount: 3,
    totalCount: 32,
    photosCount: 2,
    roster: [
      { studentId: '1', name: 'Student One', rollId: '#1', status: 'present', confidence: 98 },
      { studentId: '2', name: 'Student Two', rollId: '#2', status: 'absent' },
    ],
  },
  {
    id: 'ses-2',
    subjectId: '2',
    subjectCode: 'CS-105',
    subjectName: 'Discrete Mathematics',
    section: 'Section B',
    dateLabel: '20 Dec 2026',
    isoDate: '2026-12-20',
    timeRange: '11:00 – 11:50',
    presentCount: 26,
    absentCount: 4,
    totalCount: 30,
    photosCount: 1,
    roster: [],
  },
];

test('generateJoinCode produces unique 6-character codes', () => {
  const code = generateJoinCode(['K8M2P9', 'R4T7W2']);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
  assert.notEqual(code, 'K8M2P9');
});

test('validateSubjectForm rejects empty or malformed fields', () => {
  const bad = validateSubjectForm({ name: 'AI', code: 'CS 402!', section: '' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.code);
  assert.ok(bad.errors.section);

  const ok = validateSubjectForm({ name: 'Computer Networks', code: 'CS-402', section: 'Section A' });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});
});

test('validateJoinCode handles valid, invalid, and already-enrolled states', () => {
  const already = validateJoinCode('cs-204', TEST_SUBJECTS, ['1']);
  assert.equal(already.status, 'already-enrolled');

  const invalid = validateJoinCode('ZZZZZZ', TEST_SUBJECTS, ['1']);
  assert.equal(invalid.status, 'invalid');

  const empty = validateJoinCode('   ', TEST_SUBJECTS, []);
  assert.equal(empty.status, 'invalid');

  const valid = validateJoinCode('cs-105', TEST_SUBJECTS, ['1']);
  assert.equal(valid.status, 'valid');
  if (valid.status === 'valid') {
    assert.equal(valid.subject.code, 'CS-105');
  }
});

test('validatePhotoBatch validates type, size, and max photo count', () => {
  assert.equal(
    validatePhotoBatch([{ name: 'a.jpg', type: 'image/jpeg', size: 1000 }], 2),
    null,
  );
  assert.equal(
    validatePhotoBatch([{ name: 'notes.pdf', type: 'application/pdf', size: 1000 }], 0)?.kind,
    'invalid-type',
  );
  assert.equal(
    validatePhotoBatch([{ name: 'huge.png', type: 'image/png', size: 6 * 1024 * 1024 }], 0)?.kind,
    'too-large',
  );
  assert.equal(
    validatePhotoBatch([{ name: 'extra.jpg', type: 'image/jpeg', size: 1000 }], 10)?.kind,
    'too-many',
  );
});

test('computeDraftCounts, computeAttendancePct, and computeAverageAttendance calculate accurately', () => {
  const counts = computeDraftCounts(
    [
      { studentId: '1', name: 'A', rollId: '01', status: 'present' },
      { studentId: '2', name: 'B', rollId: '02', status: 'absent' },
      { studentId: '3', name: 'C', rollId: '03', status: 'present' },
    ],
    27,
    2,
  );
  assert.deepEqual(counts, { present: 29, absent: 3, total: 32 });
  assert.equal(computeAttendancePct(22, 24), 92);
  assert.equal(computeAttendancePct(13, 18), 72);
  assert.equal(computeAttendancePct(0, 0), 0);
  assert.equal(computeAverageAttendance([]), 0);
});

test('filterSessions filters by subject, date range, and query', () => {
  const bySubject = filterSessions(
    TEST_SESSIONS,
    {
      subjectId: '1',
      dateRange: '30d',
      query: '',
    },
    '2026-12-22',
  );
  assert.equal(bySubject.length, 1);

  const byQuery = filterSessions(
    TEST_SESSIONS,
    {
      subjectId: 'all',
      dateRange: 'all',
      query: 'Section B',
    },
    '2026-12-22',
  );
  assert.equal(byQuery.length, 1);

  const noMatch = filterSessions(
    TEST_SESSIONS,
    {
      subjectId: 'all',
      dateRange: 'all',
      query: 'nonexistent-course-xyz',
    },
    '2026-12-22',
  );
  assert.equal(noMatch.length, 0);
});

test('CSV builders output headers and rows properly', () => {
  const recordsCsv = buildRecordsCsv(TEST_SESSIONS.slice(0, 1));
  assert.ok(recordsCsv.startsWith('Subject Code,Subject Name,Section'));
  assert.ok(recordsCsv.includes('CS-204'));
  assert.ok(recordsCsv.includes('29,3,32,91%'));

  const rosterCsv = buildSessionRosterCsv(TEST_SESSIONS[0]);
  assert.ok(rosterCsv.includes('Student One,#1,Present'));
  assert.ok(rosterCsv.includes('Student Two,#2,Absent'));
});
