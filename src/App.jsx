import { useEffect, useState } from 'react'
import {
  addDays, buildPlan, daysBetween, finishDay, recoveryHours, remainingHours,
  requiredHours, riskReport, todayISO,
} from './planner.js'
import { Confetti, Hero, tilt } from './Effects.jsx'

const KEY = 'exam-sprint-v1'
const COLORS = ['#7c9cff', '#c78bfa', '#4fd1c5', '#f687b3', '#63b3ed', '#e2b08a']
const empty = () => ({ subjects: [], dailyHours: 3, today: todayISO() })

const sample = () => {
  const today = todayISO()
  const make = (id, name, inDays, difficulty) =>
    ({ id, name, examDate: addDays(today, inDays), difficulty, hours: '', done: 0 })
  return {
    today,
    dailyHours: 4,
    subjects: [
      make('a', 'DBMS', 4, 4),
      make('b', 'Data Structures', 7, 5),
      make('c', 'Mathematics', 10, 4),
    ],
  }
}

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved?.subjects ? saved : empty()
  } catch {
    return empty()
  }
}

const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const fmtHours = (h) => {
  const m = Math.round(h * 60)
  return [m >= 60 && `${Math.floor(m / 60)}h`, m % 60 && `${m % 60}m`].filter(Boolean).join(' ') || '0m'
}

export default function App() {
  const [state, setState] = useState(load)
  const [form, setForm] = useState({ name: '', examDate: '', difficulty: 3, hours: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)

  const [burst, setBurst] = useState(0)
  const [shake, setShake] = useState(false)

  useEffect(() => {
    if (!burst) return
    const t = setTimeout(() => setBurst(0), 2600)
    return () => clearTimeout(t)
  }, [burst])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage blocked */ }
  }, [state])

  const { subjects, dailyHours, today } = state
  const plan = buildPlan(subjects, dailyHours, today)
  const risks = riskReport(subjects, dailyHours, today)
  const recovery = recoveryHours(subjects, dailyHours, today)
  const atRisk = risks.filter((r) => r.status === 'At Risk')
  const byId = Object.fromEntries(subjects.map((s, i) => [s.id, { ...s, color: COLORS[i % COLORS.length] }]))
  const todayBlocks = plan.days[0]?.blocks || []

  const upcoming = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  const toStudy = upcoming.reduce((n, s) => n + remainingHours(s), 0)
  const short = atRisk.reduce((n, r) => n + r.short, 0)
  const health = toStudy ? Math.floor((100 * (toStudy - short)) / toStudy) : 100

  const addSubject = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Enter a subject name.')
    if (!form.examDate || form.examDate <= today) return setError('Exam date must be after the planner date.')
    if (form.hours !== '' && !(Number(form.hours) > 0)) return setError('Study hours must be more than 0.')
    setError('')
    setState({
      ...state,
      subjects: [...subjects, { ...form, name: form.name.trim(), difficulty: Number(form.difficulty), id: String(Date.now()), done: 0 }],
    })
    setForm({ name: '', examDate: '', difficulty: 3, hours: '' })
  }

  const endDay = (completed) => {
    const next = finishDay(state, completed)
    const after = riskReport(next.subjects, next.dailyHours, next.today)
    const changes = after
      .filter((r) => r.status !== risks.find((x) => x.id === r.id).status)
      .map((r) => `${byId[r.id].name} is now ${r.status}`)
    const head = completed ? 'Day completed.' : 'Missed day recorded. Plan recalculated.'
    setNotice({ bad: !completed, text: [head, ...changes].join(' · ') })
    setState(next)
    if (completed) setBurst(Date.now())
    else setShake(true)
  }

  const reset = () => {
    if (!window.confirm('Delete all subjects and progress?')) return
    setState(empty())
    setNotice(null)
  }

  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) })

  return (
    <div className={`app ${atRisk.length ? 'alert' : ''} ${shake ? 'shake' : ''}`}
      onAnimationEnd={(e) => e.animationName === 'shake' && setShake(false)}>
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      {burst > 0 && <Confetti id={burst} />}
      <header>
        <div>
          <h1>Exam Sprint Planner ⚡</h1>
          <p>Planner date: <b>{fmtDate(today)}</b></p>
        </div>
        <div className="actions">
          <button className="ghost" onClick={() => { setState(sample()); setNotice(null); setError('') }}>Load sample data</button>
          <button className="ghost" onClick={reset}>Reset</button>
        </div>
      </header>

      <div className="layout">
        <aside className="card">
          <h2>Add a subject</h2>
          <form onSubmit={addSubject}>
            <label>Subject<input {...field('name')} placeholder="e.g. Operating Systems" /></label>
            <label>Exam date<input type="date" min={addDays(today, 1)} {...field('examDate')} /></label>
            <label>Difficulty: {form.difficulty} / 5<input type="range" min="1" max="5" {...field('difficulty')} /></label>
            <label>Study hours needed (optional)<input type="number" min="0.5" step="0.5" {...field('hours')} placeholder={`${form.difficulty * 3} (difficulty × 3)`} /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit">Add subject</button>
          </form>
          <label className="daily">Daily study time: <b>{fmtHours(dailyHours)}</b>
            <input type="range" min="0.5" max="12" step="0.5" value={Math.min(dailyHours, 12)}
              onChange={(e) => setState({ ...state, dailyHours: Number(e.target.value) })} />
          </label>
        </aside>

        <main>
          {subjects.length === 0 ? (
            <section className="card emptybox">
              <h2>No subjects yet</h2>
              <p>Add a subject, or load sample data to see a plan.</p>
            </section>
          ) : (
            <>
              <Hero health={health} nextName={upcoming[0]?.name}
                nextDays={upcoming[0] && daysBetween(today, upcoming[0].examDate)} hoursLeft={Math.round(toStudy * 10) / 10} />
              <section>
                <h2>Exam Risk Radar</h2>
                <div className="radar">
                  {risks.map((r) => {
                    const s = byId[r.id]
                    const pct = Math.round((100 * (requiredHours(s) - remainingHours(s))) / requiredHours(s))
                    return (
                      <article className={`card risk ${r.status.replace(' ', '-')}`} key={r.id} {...tilt}>
                        <div className="row">
                          <h3><i style={{ background: s.color }} />{s.name}</h3>
                          <button className="x" aria-label={`Remove ${s.name}`}
                            onClick={() => setState({ ...state, subjects: subjects.filter((x) => x.id !== s.id) })}>×</button>
                        </div>
                        <span className="badge">{r.status}</span>
                        <p>{r.daysLeft > 0 ? `Exam in ${r.daysLeft} day${r.daysLeft > 1 ? 's' : ''}` : 'Exam date reached'} · difficulty {s.difficulty}</p>
                        <div className="bar"><div style={{ width: pct + '%', background: s.color }} /></div>
                        <small>{fmtHours(remainingHours(s))} left of {fmtHours(requiredHours(s))}
                          {r.status === 'At Risk' && ` · ${fmtHours(r.short)} won't fit`}</small>
                      </article>
                    )
                  })}
                </div>
              </section>

              {notice && <div className={`banner ${notice.bad ? 'bad' : 'good'}`} role="status">{notice.text}</div>}
              {atRisk.length > 0 && (
                <div className="banner warn">
                  {recovery ? (
                    <>
                      <span>Recover by studying <b>{fmtHours(recovery)}</b> a day (+{fmtHours(recovery - dailyHours)}).</span>
                      <button onClick={() => { setState({ ...state, dailyHours: recovery }); setNotice({ text: 'Recovery plan applied.' }) }}>Apply recovery</button>
                    </>
                  ) : <span>Not everything can fit, even at 16h a day. Reduce the hours for a subject.</span>}
                </div>
              )}

              <section className="card sprint">
                <h2>Today's Sprint</h2>
                {todayBlocks.length === 0 && <p>{plan.days.length ? 'Nothing left to study today.' : 'No upcoming exams.'}</p>}
                <ul>
                  {todayBlocks.map((b) => (
                    <li key={b.id} style={{ borderColor: byId[b.id].color }}>
                      <span>{byId[b.id].name}</span><b>{fmtHours(b.hours)}</b>
                    </li>
                  ))}
                </ul>
                {plan.days.length > 0 && (
                  <div className="actions">
                    <button className="done" onClick={() => endDay(true)}>✓ Done Today</button>
                    <button className="missed" onClick={() => endDay(false)}>Missed Today</button>
                  </div>
                )}
              </section>

              <section className="card">
                <h2>Day-by-day plan</h2>
                <ol className="timeline" key={today}>
                  {plan.days.map((d, i) => (
                    <li key={d.date} style={{ animationDelay: `${Math.min(i, 12) * 50}ms` }}>
                      <time>{fmtDate(d.date)}</time>
                      <div>
                        {d.blocks.map((b) => (
                          <span className="chip" key={b.id} style={{ borderColor: byId[b.id].color }}>
                            {byId[b.id].name} · {fmtHours(b.hours)}
                          </span>
                        ))}
                        {d.blocks.length === 0 && <span className="muted">Free / revise</span>}
                        {subjects.filter((s) => s.examDate === addDays(d.date, 1)).map((s) => (
                          <span className="muted" key={s.id}> {s.name} exam next day</span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
