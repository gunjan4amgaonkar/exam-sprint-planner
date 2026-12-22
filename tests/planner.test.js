import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, buildPlan, finishDay, recoveryHours, riskReport } from '../src/planner.js'

const start = '2026-01-01'
const sub = (id, inDays, difficulty, hours = '') =>
  ({ id, examDate: addDays(start, inDays), difficulty, hours, done: 0 })

test('never exceeds daily hours or schedules on or after the exam', () => {
  const subjects = [sub('a', 3, 5), sub('b', 8, 2)]
  for (const d of buildPlan(subjects, 3, start).days) {
    assert.ok(d.blocks.reduce((s, b) => s + b.hours, 0) <= 3)
    for (const b of d.blocks) assert.ok(d.date < subjects.find((s) => s.id === b.id).examDate)
  }
})
test('schedules every required hour when there is time', () => {
  const { days, unmet } = buildPlan([sub('a', 10, 3, 7.25)], 2, start)
  assert.equal(days.flatMap((d) => d.blocks).reduce((s, b) => s + b.hours, 0), 7.25)
  assert.equal(unmet.a, 0)
})
test('missed day adds risk and recovery fixes it', () => {
  const state = { subjects: [sub('a', 3, 3, 9)], dailyHours: 3, today: start }
  assert.equal(riskReport(state.subjects, 3, start)[0].status, 'Tight')
  const next = finishDay(state, false)
  assert.equal(riskReport(next.subjects, 3, next.today)[0].status, 'At Risk')
  assert.equal(recoveryHours(next.subjects, 3, next.today), 4.5)
})
test('done day credits hours', () => {
  const next = finishDay({ subjects: [sub('a', 5, 3)], dailyHours: 2, today: start }, true)
  assert.equal(next.subjects[0].done, 2)
})
test('never reports At Risk when an ordering exists that fits', () => {
  const subjects = [sub('a', 4, 4), sub('b', 7, 5), sub('c', 10, 4)]
  assert.ok(riskReport(subjects, 4, start).every((r) => r.status !== 'At Risk'))
  assert.equal(riskReport([sub('x', 2, 1, 4), sub('y', 9, 5, 14)], 2, start).filter((r) => r.status === 'At Risk').length, 0)
})
