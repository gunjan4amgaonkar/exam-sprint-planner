export const BLOCK = 0.5 // hours

const toDate = (iso) => new Date(iso + 'T00:00:00Z')
export const addDays = (iso, n) => {
  const d = toDate(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000)
export const todayISO = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const requiredHours = (s) => Number(s.hours) || s.difficulty * 3
// Rounded to whole minutes, so focus time never leaves tiny remainders
export const remainingHours = (s) => Math.max(0, Math.round((requiredHours(s) - (s.done || 0)) * 60) / 60)

// Hours already logged with the Focus timer today
export const focusedHours = (state) =>
  state.subjects.reduce((n, s) => n + (state.focused?.[s.id] || 0), 0)

// Today's priority: hours needed per day, weighted by difficulty. Highest goes first.
export const priority = (s, date) =>
  (remainingHours(s) / daysBetween(date, s.examDate)) * (1 + s.difficulty / 5)

// Add focus-timer time to a subject, never beyond what it still needs
export function logFocus(state, id, hours) {
  const subject = state.subjects.find((s) => s.id === id)
  const add = subject ? Math.min(hours, remainingHours(subject)) : 0
  if (!(add > 0)) return state
  return {
    ...state,
    subjects: state.subjects.map((s) => (s.id === id ? { ...s, done: (s.done || 0) + add } : s)),
    focused: { ...state.focused, [id]: (state.focused?.[id] || 0) + add },
  }
}

// Pure function: same inputs always give the same plan.
// usedToday = hours already studied on the first day, so they are not planned twice.
export function buildPlan(subjects, dailyHours, start, usedToday = 0) {
  const left = Object.fromEntries(subjects.map((s) => [s.id, remainingHours(s)]))
  const upcoming = subjects.filter((s) => s.examDate > start)
  const lastExam = upcoming.reduce((m, s) => (s.examDate > m ? s.examDate : m), start)
  const days = []

  for (let date = start; date < lastExam; date = addDays(date, 1)) {
    const hours = {}
    const available = date === start ? Math.max(0, dailyHours - usedToday) : dailyHours
    for (let used = 0, step = 0; available - used > 1e-6; used += step) {
      let best = null
      let bestScore = 0
      const open = upcoming
        .filter((s) => s.examDate > date && left[s.id] > 1e-6)
        .sort((a, b) => a.examDate.localeCompare(b.examDate))
      // If time up to an exam has no slack left, only subjects due by then may be picked.
      const perDay = Math.floor(dailyHours / BLOCK) * BLOCK
      let demand = 0
      let deadline = null
      for (const s of open) {
        demand += left[s.id]
        const capacity = available - used + (daysBetween(date, s.examDate) - 1) * perDay
        // less than one block of slack left (also works with odd minutes)
        if (demand > capacity - BLOCK + 1e-6) { deadline = s.examDate; break }
      }
      for (const s of open) {
        if (deadline && s.examDate > deadline) continue
        const urgency = left[s.id] / daysBetween(date, s.examDate)
        const score = urgency * (1 + s.difficulty / 5)
        if (score > bestScore) [best, bestScore] = [s, score]
      }
      if (!best) break
      step = Math.min(BLOCK, left[best.id], available - used)
      hours[best.id] = (hours[best.id] || 0) + step
      left[best.id] -= step
    }
    days.push({ date, blocks: Object.entries(hours).map(([id, h]) => ({ id, hours: h })) })
  }
  for (const id in left) if (left[id] < 1e-6) left[id] = 0
  return { days, unmet: left }
}

// Safe / Tight / At Risk / Done / Exam passed for every subject
export function riskReport(subjects, dailyHours, start, usedToday = 0) {
  const { unmet } = buildPlan(subjects, dailyHours, start, usedToday)
  const ifMissed = buildPlan(subjects, dailyHours, addDays(start, 1)).unmet
  return subjects.map((s) => {
    const daysLeft = daysBetween(start, s.examDate)
    const base = { id: s.id, daysLeft, short: unmet[s.id] }
    if (remainingHours(s) === 0) return { ...base, status: 'Done', short: 0 }
    if (daysLeft <= 0) return { ...base, status: 'Exam passed' }
    if (unmet[s.id] > 0) return { ...base, status: 'At Risk' }
    // Safe = you can miss today and still finish
    const safe = daysLeft > 1 && ifMissed[s.id] === 0
    return { ...base, status: safe ? 'Safe' : 'Tight' }
  })
}

const shortTotal = (subjects, daily, start, usedToday) =>
  Object.entries(buildPlan(subjects, daily, start, usedToday).unmet)
    .filter(([id]) => subjects.find((s) => s.id === id).examDate > start)
    .reduce((sum, [, h]) => sum + h, 0)

// Smallest daily hours (in 30-minute steps) that fits everything, or null
export function recoveryHours(subjects, dailyHours, start, usedToday = 0) {
  if (shortTotal(subjects, dailyHours, start, usedToday) === 0) return null
  for (let h = dailyHours + BLOCK; h <= 16; h += BLOCK) {
    if (shortTotal(subjects, h, start, usedToday) === 0) return h
  }
  return null
}

// Done: credit today's blocks. Missed: credit nothing. Both move to the next day.
export function finishDay(state, completed) {
  const { subjects, dailyHours, today } = state
  const blocks = buildPlan(subjects, dailyHours, today, focusedHours(state)).days[0]?.blocks || []
  return {
    ...state,
    focused: {},
    today: addDays(today, 1),
    subjects: subjects.map((s) => {
      const b = completed && blocks.find((x) => x.id === s.id)
      return b ? { ...s, done: (s.done || 0) + b.hours } : s
    }),
  }
}
