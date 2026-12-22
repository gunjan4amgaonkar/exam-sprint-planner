import { useState } from 'react'
import { daysBetween, priority, remainingHours } from './planner.js'
import { fmtHours } from './views.jsx'

// Today's study blocks. Each one can show why the planner picked it.
export default function Why({ blocks, subjects, today, byId }) {
  const [open, setOpen] = useState(null)
  const ranked = subjects
    .filter((s) => s.examDate > today && remainingHours(s) > 0)
    .map((s) => ({ ...s, score: priority(s, today), daysLeft: daysBetween(today, s.examDate) }))
    .sort((a, b) => b.score - a.score)
  const top = ranked[0]?.score || 1
  const shown = open === null ? blocks[0]?.id : open

  return (
    <ul className="blocks whylist">
      {blocks.map((b) => {
        const rank = ranked.findIndex((s) => s.id === b.id)
        const s = ranked[rank]
        const isOpen = shown === b.id
        return (
          <li key={b.id} style={{ borderColor: byId[b.id].color, '--c': byId[b.id].color }}>
            <button type="button" className="whyhead" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? '' : b.id)}>
              <span>{byId[b.id].name}</span>
              <em>{isOpen ? 'Hide reason ▴' : 'Why this today? ▾'}</em>
              <b>{fmtHours(b.hours)}</b>
            </button>
            {isOpen && s && (
              <div className="whybody">
                <p>
                  <strong>Priority #{rank + 1} of {ranked.length}.</strong>{' '}
                  {fmtHours(remainingHours(s))} to cover in {s.daysLeft} day{s.daysLeft === 1 ? '' : 's'} is about {fmtHours(remainingHours(s) / s.daysLeft)} a day, and difficulty {s.difficulty}/5 adds {s.difficulty * 20}% weight.
                </p>
                <div className="chips">
                  <span>📅 {s.daysLeft} days left</span>
                  <span>⚡ Difficulty {s.difficulty}/5</span>
                  <span>⏱ {fmtHours(remainingHours(s))} left</span>
                </div>
                <div className="scores" aria-label="Priority scores">
                  {ranked.map((r) => (
                    <div key={r.id} className={r.id === s.id ? 'me' : ''} style={{ '--c': byId[r.id].color }}>
                      <span>{r.name}</span>
                      <i><u style={{ width: `${(100 * r.score) / top}%` }} /></i>
                      <b>{r.score.toFixed(1)}</b>
                    </div>
                  ))}
                </div>
                <small>Score = hours left ÷ days left × (1 + difficulty ÷ 5). It is rechecked every 30 minutes, so time is shared as scores change, and a close deadline can move a subject ahead.</small>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
