import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTimetable } from '../src/timetable.js'

const today = '2026-12-22'
const pairs = (text) => parseTimetable(text, today).map((r) => `${r.name}=${r.examDate}`)

test('reads common date styles and works out the year', () => {
  assert.deepEqual(pairs('DBMS - 26/12\nData Structures - 29 Dec\nMathematics - 01/01'),
    ['DBMS=2026-12-26', 'Data Structures=2026-12-29', 'Mathematics=2027-01-01'])
  assert.deepEqual(pairs('Operating Systems: 5th January 2027\nJan 7, 2027 Computer Networks\nJava 2027-01-09'),
    ['Operating Systems=2027-01-05', 'Computer Networks=2027-01-07', 'Java=2027-01-09'])
})
test('reads table rows with serial numbers, codes, days and times', () => {
  assert.deepEqual(pairs('Sr Date Day Time Subject\n1 | 26/12/2026 | Saturday | 10:00 AM to 01:00 PM | IT301 Database Management Systems\n2. 29-12-26 Tuesday 2.00 pm - 5.00 pm Engineering Mathematics III'),
    ['Database Management Systems=2026-12-26', 'Engineering Mathematics III=2026-12-29'])
})
test('handles a subject on the line above its date and ignores other text', () => {
  assert.deepEqual(pairs('SIPNA COLLEGE\nTimetable\n\nData Mining\n04/01/2027\nAll the best'), ['Data Mining=2027-01-04'])
  assert.deepEqual(pairs('nothing to see here\nRoom 12'), [])
  assert.deepEqual(pairs('DBMS 31/02'), [])
})
test('tidies marks and roman numerals left over from reading a photo', () => {
  assert.deepEqual(pairs("~~ Maths Ill 01/01\n' Physics Il 02/01"), ['Maths III=2027-01-01', 'Physics II=2027-01-02'])
})
