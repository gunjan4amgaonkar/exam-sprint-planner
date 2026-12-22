import { useMemo } from 'react'

const PARTY = ['#22d3ee', '#a78bfa', '#f472b6', '#facc15', '#4ade80']

export function Confetti({ id }) {
  const bits = useMemo(() => Array.from({ length: 80 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.35,
    drift: Math.random() * 200 - 100,
    color: PARTY[i % PARTY.length],
  })), [id])
  return (
    <div className="confetti" aria-hidden="true" key={id}>
      {bits.map((b, i) => (
        <span key={i} style={{ left: b.left + '%', background: b.color, animationDelay: b.delay + 's', '--drift': b.drift + 'px' }} />
      ))}
    </div>
  )
}

export function Hero({ health, nextName, nextDays, hoursLeft }) {
  return (
    <section className="hero card">
      <div className="ring" style={{ '--p': health }} role="img" aria-label={`Plan health ${health} percent`}>
        <div><b>{health}%</b><small>plan health</small></div>
      </div>
      <div className="countdown">
        <small>Next exam</small>
        <strong>{nextDays ?? '–'}</strong>
        <span>{nextName ? `day${nextDays === 1 ? '' : 's'} to ${nextName}` : 'no upcoming exam'}</span>
      </div>
      <div className="countdown">
        <small>Still to study</small>
        <strong>{hoursLeft}</strong>
        <span>hours</span>
      </div>
      <p className="mood">{health === 100 ? '🚀 Everything fits. Keep the streak going.' : '🔥 Red alert: the plan needs rescue.'}</p>
    </section>
  )
}

// 3D tilt that follows the pointer
export const tilt = {
  onPointerMove(e) {
    if (e.pointerType !== 'mouse') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${-y * 12}deg`)
    el.style.setProperty('--ry', `${x * 12}deg`)
  },
  onPointerLeave(e) {
    e.currentTarget.style.setProperty('--rx', '0deg')
    e.currentTarget.style.setProperty('--ry', '0deg')
  },
}
