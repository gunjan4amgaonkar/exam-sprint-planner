// Everything here is derived from real Done / Missed actions.
export const hoursDone = (history) =>
  history.filter((h) => h.completed).reduce((n, h) => n + h.blocks.reduce((m, b) => m + b.hours, 0), 0)

export function streak(history) {
  let n = 0
  for (let i = history.length - 1; i >= 0 && history[i].completed; i--) n++
  return n
}

export function badges(history, subjects, remaining) {
  const done = history.filter((h) => h.completed).length
  let best = 0
  let run = 0
  history.forEach((h) => { run = h.completed ? run + 1 : 0; best = Math.max(best, run) })
  return [
    { icon: '🚀', name: 'Lift-off', hint: 'Complete your first day', got: done >= 1 },
    { icon: '🔥', name: 'On fire', hint: '3 days in a row', got: best >= 3 },
    { icon: '⏱️', name: 'Ten hours', hint: 'Study 10 planned hours', got: hoursDone(history) >= 10 },
    { icon: '💪', name: 'Comeback', hint: 'Complete a day right after a miss', got: history.some((h, i) => i > 0 && h.completed && !history[i - 1].completed) },
    { icon: '🏆', name: 'Subject cleared', hint: 'Finish all hours of a subject', got: subjects.some((s) => remaining(s) === 0) },
  ]
}
