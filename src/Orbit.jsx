import { useState } from 'react'
import { remainingHours } from './planner.js'
import { fmtDate, fmtHours } from './views.jsx'

const tag = (name) => (name.includes(' ') ? name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3) : name.slice(0, 4)).toUpperCase()

// Subjects circle "Today": sooner exam = closer orbit, more hours left = bigger planet.
export default function Orbit({ subjects, today, risks, byId }) {
  const [picked, setPicked] = useState(null)
  const list = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  if (!list.length) return null

  const riskOf = (id) => risks.find((r) => r.id === id)
  const most = Math.max(1, ...list.map(remainingHours))
  const active = list.find((s) => s.id === picked) || list[0]
  const info = riskOf(active.id)

  return (
    <section className="card orbitbox">
      <div className="orbitinfo">
        <h2>Exam Orbit</h2>
        <p className="muted">Closer means the exam is sooner. Bigger means more hours left. Tap a planet.</p>
        <div className="orbitpick" aria-live="polite" style={{ '--c': byId[active.id].color }}>
          <b>{active.name}</b>
          <span>{fmtDate(active.examDate)} · {info.daysLeft} day{info.daysLeft === 1 ? '' : 's'} left</span>
          <span>{remainingHours(active) ? `${fmtHours(remainingHours(active))} to study` : 'Fully revised'}</span>
          <span className={`badge ${info.status.replace(' ', '-')}`}>{info.status}</span>
        </div>
      </div>
      <div className={`orbit ${picked ? 'held' : ''}`} onClick={() => setPicked(null)}>
        <div className="core">Today</div>
        {list.map((s, i) => {
          const radius = list.length === 1 ? 32 : 19 + (i * 24) / (list.length - 1)
          const size = 30 + 26 * (remainingHours(s) / most)
          return (
            <div key={s.id} className="olane">
              <i className="oring" style={{ inset: `${50 - radius}%` }} />
              <div className="oarm" style={{ '--a': `${(i * 137) % 360}deg`, '--t': `${18 + i * 9}s` }}>
                <button
                  className={`planet ${riskOf(s.id).status === 'At Risk' ? 'danger' : ''} ${s.id === active.id ? 'on' : ''}`}
                  style={{ top: `${50 - radius}%`, '--size': `${size}px`, '--c': byId[s.id].color }}
                  aria-label={`${s.name}, exam ${fmtDate(s.examDate)}`}
                  onClick={(e) => { e.stopPropagation(); setPicked(s.id) }}
                >
                  <span>{tag(s.name)}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
