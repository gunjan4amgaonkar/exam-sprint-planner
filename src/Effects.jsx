import { useEffect, useMemo, useState } from 'react'

const PARTY = ['#6366f1', '#a855f7', '#22d3ee', '#fbbf24', '#34d399']

export function Confetti({ id }) {
  const bits = useMemo(() => Array.from({ length: 80 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.35,
    drift: Math.random() * 200 - 100,
    color: PARTY[i % PARTY.length],
  })), [id])
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={`${id}-${i}`} style={{ left: b.left + '%', background: b.color, animationDelay: b.delay + 's', '--drift': b.drift + 'px' }} />
      ))}
    </div>
  )
}

export function Ring({ percent, color = 'var(--cyan)', size = 140, label, children }) {
  return (
    <div className="ring" role="img" aria-label={label} style={{ '--p': percent, '--c': color, '--size': size + 'px' }}>
      <div>{children}</div>
    </div>
  )
}

// Distance from the centre = days left, colour = risk.
export function Radar({ risks, byId, healed = [] }) {
  const live = risks.filter((r) => r.daysLeft > 0)
  const max = Math.max(1, ...live.map((r) => r.daysLeft))
  return (
    <div className="scope" role="img" aria-label={live.map((r) => `${byId[r.id].name}: ${r.status}, ${r.daysLeft} days`).join('; ') || 'No upcoming exams'}>
      <div className="sweep" />
      {live.map((r, i) => {
        const angle = (i / live.length) * 2 * Math.PI - Math.PI / 3
        const dist = 12 + 28 * (r.daysLeft / max)
        return (
          <span key={r.id} className={`blip ${r.status.replace(' ', '-')} ${healed.includes(r.id) ? 'healed' : ''}`}
            style={{ left: `${50 + dist * Math.cos(angle)}%`, top: `${50 + dist * Math.sin(angle)}%` }}>
            <em>{byId[r.id].name}</em>
          </span>
        )
      })}
    </div>
  )
}

// 25/5 timer based on a clock time, so it stays accurate in a background tab.
const LENGTH = { focus: 25 * 60, break: 5 * 60 }
export function usePomodoro() {
  const [mode, setMode] = useState('focus')
  const [left, setLeft] = useState(LENGTH.focus)
  const [end, setEnd] = useState(null)
  const [rounds, setRounds] = useState(0)

  useEffect(() => {
    if (!end) return
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(s)
      if (s > 0) return
      clearInterval(t)
      const next = mode === 'focus' ? 'break' : 'focus'
      if (mode === 'focus') setRounds((r) => r + 1)
      setMode(next); setLeft(LENGTH[next]); setEnd(null)
    }, 250)
    return () => clearInterval(t)
  }, [end, mode])

  return {
    mode, left, rounds, running: !!end, total: LENGTH[mode],
    toggle: () => setEnd(end ? null : Date.now() + left * 1000),
    reset: (m = mode) => { setEnd(null); setMode(m); setLeft(LENGTH[m]) },
  }
}
