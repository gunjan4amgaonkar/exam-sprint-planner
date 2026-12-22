import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, buildPlan, finishDay, focusedHours, logFocus, recoveryHours, riskReport } from '../src/planner.js'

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

test('focus time counts once: added to progress, removed from today', () => {
  const state = { subjects: [sub('a', 5, 3, 10)], dailyHours: 3, today: start }
  const next = logFocus(state, 'a', 1)
  assert.equal(next.subjects[0].done, 1)
  assert.equal(focusedHours(next), 1)
  assert.equal(buildPlan(next.subjects, 3, start, 1).days[0].blocks[0].hours, 2)
  const done = finishDay(next, true)
  assert.equal(done.subjects[0].done, 3)
  assert.equal(focusedHours(done), 0)
  assert.equal(finishDay(next, false).subjects[0].done, 1)
})
test('focus time never goes beyond the hours a subject needs', () => {
  const next = logFocus({ subjects: [sub('a', 5, 1, 0.5)], dailyHours: 2, today: start }, 'a', 3)
  assert.equal(next.subjects[0].done, 0.5)
})

test('logging odd minutes does not waste study time or create false risk', () => {
  const state = { subjects: [sub('a', 3, 3, 9)], dailyHours: 3, today: start }
  const next = logFocus(state, 'a', 25 / 60)
  const plan = buildPlan(next.subjects, 3, start, 25 / 60)
  assert.equal(plan.unmet.a, 0)
  assert.equal(Math.round(plan.days[0].blocks[0].hours * 60), 155)
})
test('leftover minutes are filled, so logging time never adds risk', () => {
  const subjects = [sub('a', 4, 4), sub('b', 7, 5), sub('c', 10, 4)]
  const state = { subjects, dailyHours: 4, today: start }
  for (let min = 1; min <= 240; min++) {
    const next = logFocus(state, 'a', min / 60)
    const { unmet } = buildPlan(next.subjects, 4, start, focusedHours(next))
    assert.deepEqual(unmet, { a: 0, b: 0, c: 0 }, `after ${min} minutes`)
  }
})
