import { useEffect, useRef, useState } from 'react'
import Icon from './Icons.jsx'
import { daysBetween, remainingHours } from './planner.js'
import { fmtDate, fmtHours } from './views.jsx'

// Bell with a badge. The badge counts exams that are within 7 days or at risk.
export default function Bell({ subjects, today, risks, byId, remind, onToggle }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (!open) return
    const outside = (e) => !box.current.contains(e.target) && setOpen(false)
    const escape = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const items = subjects
    .filter((s) => s.examDate > today)
    .sort((a, b) => a.examDate.localeCompare(b.examDate))
    .map((s) => ({ ...s, days: daysBetween(today, s.examDate), atRisk: risks.find((r) => r.id === s.id)?.status === 'At Risk' }))
  const urgent = items.filter((s) => s.atRisk || (s.days <= 7 && remainingHours(s) > 0)).length

  return (
    <div className="bell" ref={box}>
      <button type="button" className="ghost bellbtn" aria-expanded={open} aria-label={`Notifications, ${urgent} need attention`} onClick={() => setOpen(!open)}>
        <Icon name="bell" size={19} />
        {urgent > 0 && <span className="bellcount">{urgent}</span>}
      </button>
      {open && (
        <div className="bellpanel">
          <h3>Exam reminders</h3>
          {!items.length && <p className="muted">No upcoming exams yet.</p>}
          <ul>
            {items.map((s) => (
              <li key={s.id} style={{ '--c': byId[s.id].color }}>
                <div>
                  <b>{s.name}</b>
                  <small>{fmtDate(s.examDate)} · {remainingHours(s) ? `${fmtHours(remainingHours(s))} to study` : 'fully revised'}</small>
                  {s.atRisk && <small className="bellrisk">⚠ May not fit in your daily hours</small>}
                </div>
                <strong>{s.days}<span>day{s.days === 1 ? '' : 's'}</span></strong>
              </li>
            ))}
          </ul>
          <button type="button" className={`small ${remind ? 'ghost' : ''}`} onClick={onToggle}>{remind ? 'Turn off pop-up reminders' : 'Turn on pop-up reminders'}</button>
        </div>
      )}
    </div>
  )
}
