import { useState } from 'react'

export function StatCard({ title, value, icon, tone = 'blue', note }) {
  return (
    <article className="card kpi">
      <div className="row"><span className="muted">{title}</span><span className={`chipicon ${tone}`} aria-hidden="true">{icon}</span></div>
      <strong>{value}</strong>
      <p className="muted">{note}</p>
    </article>
  )
}

// Donut drawn with SVG circles; each slice is a dash on the same ring.
export function Donut({ items, total, centre }) {
  const sum = items.reduce((n, i) => n + i.value, 0)
  let start = 0
  return (
    <div className="donutwrap">
      <div className="donut">
        <svg viewBox="0 0 42 42" role="img" aria-label={items.map((i) => `${i.name} ${i.text}`).join(', ') || 'Nothing to show'}>
          <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--line)" strokeWidth="5" />
          {items.map((i) => {
            const share = (100 * i.value) / sum
            const offset = 25 - start
            start += share
            return <circle key={i.id} cx="21" cy="21" r="15.915" fill="none" stroke={i.color} strokeWidth="5"
              strokeDasharray={`${Math.max(0, share - 0.8)} ${100 - Math.max(0, share - 0.8)}`} strokeDashoffset={offset} />
          })}
        </svg>
        <div><small>{centre}</small><b>{total}</b></div>
      </div>
      <ul>
        {items.map((i) => (
          <li key={i.id}><i style={{ background: i.color }} /><span>{i.name}</span><em>{Math.round((100 * i.value) / sum)}%</em><b>{i.text}</b></li>
        ))}
      </ul>
    </div>
  )
}

export function DayBars({ days, max }) {
  const [active, setActive] = useState(null)
  return (
    <>
      <p className="muted readout" aria-live="polite">{active ? `${active.label}: ${active.text}` : 'Tap a bar to see that day'}</p>
      <div className="chart">
        <div className="axis" aria-hidden="true"><span>{max}h</span><span>{max / 2}h</span><span>0h</span></div>
        <div className="columns">
          {days.map((d) => (
            <button key={d.date} className="column" aria-label={`${d.label}: ${d.text}`}
              onClick={() => setActive(d)} onMouseEnter={() => setActive(d)} onFocus={() => setActive(d)}>
              <span style={{ height: `${Math.min(100, (100 * d.hours) / max)}%` }} />
              <small>{Number(d.date.slice(8))}</small>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
