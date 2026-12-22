import { useState } from 'react'
import { addDays, daysBetween, focusedHours, remainingHours, requiredHours } from './planner.js'
import { Radar, Ring } from './Effects.jsx'
import { badges, hoursDone, streak } from './stats.js'
import { DayBars, Donut, StatCard } from './Charts.jsx'
import Orbit from './Orbit.jsx'
import Why from './Why.jsx'
import Import from './Import.jsx'

export const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtHours = (h) => {
  const m = Math.round(h * 60)
  return [m >= 60 && `${Math.floor(m / 60)}h`, m % 60 && `${m % 60}m`].filter(Boolean).join(' ') || '0m'
}
const cls = (status) => status.replace(' ', '-')
const percentOf = (s) => Math.round((100 * (requiredHours(s) - remainingHours(s))) / requiredHours(s))
const Stars = ({ n }) => <span className="stars" aria-label={`Difficulty ${n} of 5`}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>

export function EmptyState({ onSample }) {
  return (
    <section className="card glow center">
      <div className="rocket" aria-hidden="true">🚀</div>
      <h2>Ready to revise?</h2>
      <p>Add your exams, or try the sample data to see the planner work.</p>
      <div className="actions centered">
        <button onClick={onSample}>Load sample data</button>
        <a className="button ghost" href="#subjects">📤 Upload timetable</a>
        <a className="button ghost" href="#subjects">Add a subject</a>
      </div>
    </section>
  )
}

export function Home({ state, plan, risks, byId, recovery, notice, actions, healed }) {
  const { subjects, today } = state
  const blocks = plan.days[0]?.blocks || []
  const upcoming = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  const next = upcoming[0]
  const toStudy = upcoming.reduce((n, s) => n + remainingHours(s), 0)
  const atRisk = risks.filter((r) => r.status === 'At Risk')
  const short = atRisk.reduce((n, r) => n + r.short, 0)
  const health = toStudy ? Math.floor((100 * (toStudy - short)) / toStudy) : 100
  const total = subjects.reduce((n, s) => n + requiredHours(s), 0)
  const done = total - subjects.reduce((n, s) => n + remainingHours(s), 0)
  const soon = next && daysBetween(today, next.examDate)
  const slices = upcoming.filter((s) => remainingHours(s) > 0)
    .map((s) => ({ id: s.id, name: s.name, color: byId[s.id].color, value: remainingHours(s), text: fmtHours(remainingHours(s)) }))
  const days = plan.days.slice(0, 14).map((d) => {
    const hours = d.blocks.reduce((n, b) => n + b.hours, 0)
    return { date: d.date, label: fmtDate(d.date), hours, text: d.blocks.map((b) => `${byId[b.id].name} ${fmtHours(b.hours)}`).join(', ') || 'free' }
  })

  return (
    <>
      {notice && <div className={`banner ${notice.bad ? 'bad' : 'good'}`} role="status">{notice.text}</div>}
      <div className="alerts">
        {atRisk.length > 0 && (
          <div className="card alertcard">
            <i className="dot amber" />
            <div>
              <b>{atRisk.map((r) => byId[r.id].name).join(', ')} may not fit</b>
              <p className="muted">{recovery ? `Study ${fmtHours(recovery)} a day (+${fmtHours(recovery - state.dailyHours)}) to recover.` : 'Reduce the hours for a subject.'}</p>
            </div>
            {recovery && <button className="small" onClick={actions.applyRecovery}>Apply recovery</button>}
          </div>
        )}
        {next && (
          <div className="card alertcard">
            <i className="dot blue" />
            <div><b>{next.name} exam {soon === 1 ? 'is tomorrow' : `in ${soon} days`}</b><p className="muted">{fmtHours(remainingHours(next))} still to study.</p></div>
          </div>
        )}
      </div>

      <div className="kpis">
        <StatCard title="Still to study" value={fmtHours(toStudy)} icon="↗" tone="red" note={`across ${upcoming.length} upcoming exam${upcoming.length === 1 ? '' : 's'}`} />
        <StatCard title="Completed" value={fmtHours(done)} icon="✓" tone="green" note={total ? `${Math.round((100 * done) / total)}% of all planned hours` : 'nothing planned yet'} />
        <StatCard title="Next exam" value={next ? `${soon}d` : '–'} icon="⏳" note={next ? `${next.name} · ${fmtDate(next.examDate)}` : 'none scheduled'} />
        <StatCard title="Plan health" value={`${health}%`} icon="%" note={atRisk.length ? `${fmtHours(short)} will not fit` : 'everything fits'} />
      </div>

      <Orbit subjects={subjects} today={today} risks={risks} byId={byId} />

      <div className="charts">
        <section className="card">
          <h2>Where your hours go</h2>
          <p className="muted">{slices.length} subject{slices.length === 1 ? '' : 's'} left to study</p>
          <Donut items={slices} total={fmtHours(toStudy)} centre="Total left" />
        </section>
        <section className="card">
          <h2>Study plan by day</h2>
          <DayBars days={days} max={Math.max(1, state.dailyHours)} />
        </section>
      </div>

      <section className="card sprint glow">
        <h2>Today's Revision</h2>
        {focusedHours(state) > 0 && <p className="muted">🎯 {fmtHours(focusedHours(state))} already logged with the Focus timer today.</p>}
        {blocks.length === 0 && <p className="muted">{plan.days.length ? 'Nothing more to study today.' : 'No upcoming exams.'}</p>}
        <Why blocks={blocks} subjects={subjects} today={today} byId={byId} />
        {plan.days.length > 0 && (
          <div className="actions big">
            <button className="done" onClick={() => actions.endDay(true)}>✓ Done Today</button>
            <button className="missed" onClick={() => actions.endDay(false)}>Missed Today</button>
          </div>
        )}
      </section>

      <section className="card radarbox">
        <div>
          <h2>Exam Risk Radar</h2>
          <ul className="legend">
            {risks.map((r) => (
              <li key={r.id} className={healed.includes(r.id) ? 'healed' : ''}><span><i style={{ background: byId[r.id].color }} />{byId[r.id].name}</span><span className={`badge ${cls(r.status)}`}>{r.status}</span></li>
            ))}
          </ul>
          <p className="muted">Closer to the centre means the exam is sooner.</p>
        </div>
        <Radar risks={risks} byId={byId} healed={healed} />
      </section>
    </>
  )
}

const blank = { name: '', examDate: '', difficulty: 3, hours: '' }

export function Subjects({ state, risks, byId, actions }) {
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const { subjects, today, dailyHours } = state
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) })
  const cancel = () => { setForm(blank); setEditing(null); setError('') }

  const submit = (e) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) return setError('Enter a subject name.')
    if (subjects.some((s) => s.id !== editing && s.name.toLowerCase() === name.toLowerCase())) return setError('This subject already exists.')
    if (!form.examDate || form.examDate <= today) return setError('Exam date must be after the planner date.')
    if (form.hours !== '' && !(Number(form.hours) > 0)) return setError('Study hours must be more than 0.')
    const data = { name, examDate: form.examDate, difficulty: Number(form.difficulty), hours: form.hours }
    actions.setSubjects(editing
      ? subjects.map((s) => (s.id === editing ? { ...s, ...data } : s))
      : [...subjects, { ...data, id: String(Date.now()), done: 0 }])
    cancel()
  }

  const hoursLeft = subjects.reduce((n, x) => n + remainingHours(x), 0)
  const levels = ['Easy', 'Light', 'Medium', 'Hard', 'Brutal']
  const edit = (x) => { setEditing(x.id); setForm({ name: x.name, examDate: x.examDate, difficulty: x.difficulty, hours: x.hours }); setError(''); window.scrollTo(0, 0) }
  const remove = (x) => {
    if (!window.confirm(`Delete ${x.name}?`)) return
    actions.setSubjects(subjects.filter((y) => y.id !== x.id))
    if (editing === x.id) cancel()
  }

  return (
    <>
      <section className="pagehero">
        <div>
          <h2>Your subjects</h2>
          <p>{subjects.length} subject{subjects.length === 1 ? '' : 's'} · {fmtHours(hoursLeft)} left to study</p>
        </div>
        <label className="daily">
          <span>Daily study time <b>{fmtHours(dailyHours)}</b></span>
          <input type="range" min="0.5" max="16" step="0.5" value={dailyHours} onChange={(e) => actions.setDaily(Number(e.target.value))} />
        </label>
      </section>

      <Import subjects={subjects} today={today} onAdd={(list) => actions.setSubjects([...subjects, ...list])} />

      <form className="card form subform" onSubmit={submit} noValidate>
        <h2>{editing ? '✏️ Edit subject' : '➕ Add a subject'}</h2>
        <label>Subject<input {...field('name')} placeholder="e.g. Operating Systems" /></label>
        <label>Exam date<input type="date" min={addDays(today, 1)} {...field('examDate')} /></label>
        <fieldset className="diffpick">
          <legend>Difficulty</legend>
          {levels.map((name, i) => (
            <button type="button" key={name} aria-pressed={Number(form.difficulty) === i + 1} onClick={() => setForm({ ...form, difficulty: i + 1 })}>
              <b>{i + 1}</b><span>{name}</span>
            </button>
          ))}
        </fieldset>
        <label>Study hours (optional)<input type="number" min="0.5" step="0.5" {...field('hours')} placeholder={`${form.difficulty * 3} (difficulty × 3)`} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit">{editing ? 'Save changes' : 'Add subject'}</button>
          {editing && <button type="button" className="ghost" onClick={cancel}>Cancel</button>}
        </div>
      </form>

      <div className="grid">
        {subjects.map((x, i) => {
          const risk = risks.find((r) => r.id === x.id)
          return (
            <article key={x.id} className={`card scard rise ${cls(risk.status)}`} style={{ '--c': byId[x.id].color, '--i': i }}>
              <header>
                <div><h3>{x.name}</h3><Stars n={x.difficulty} /></div>
                <span className={`badge ${cls(risk.status)}`}>{risk.status}</span>
              </header>
              <div className="scardbody">
                <Ring percent={percentOf(x)} color={byId[x.id].color} size={96} label={`${x.name} ${percentOf(x)} percent done`}><b>{percentOf(x)}%</b></Ring>
                <div className="countdown">
                  <strong>{risk.daysLeft > 0 ? risk.daysLeft : '–'}</strong>
                  <span>{risk.daysLeft > 0 ? `day${risk.daysLeft === 1 ? '' : 's'} left` : 'exam passed'}</span>
                </div>
              </div>
              <p className="muted">📅 {fmtDate(x.examDate)} · ⏱ {fmtHours(remainingHours(x))} to study</p>
              <div className="actions">
                <button className="ghost small" onClick={() => edit(x)}>Edit</button>
                <button className="ghost small" onClick={() => remove(x)}>Delete</button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

export function Plan({ state, plan, byId, actions, version }) {
  const { subjects, today, dailyHours } = state
  if (!plan.days.length) return <section className="card center"><h2>No plan yet</h2><p>Add a subject with a future exam date.</p></section>
  const offset = (new Date(today + 'T00:00:00').getDay() + 6) % 7
  const examsOn = (date) => subjects.filter((s) => s.examDate === date)
  const upcoming = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  const lastExam = upcoming.at(-1)?.examDate || today
  const calendar = Array.from({ length: Math.min(daysBetween(today, lastExam) + 1, 84) }, (_, i) => addDays(today, i))
  const hoursOn = (day) => day.blocks.reduce((n, b) => n + b.hours, 0)
  const planned = plan.days.reduce((n, d) => n + hoursOn(d), 0)

  return (
    <>
      <section className="planhero">
        <div>
          <h2>Your road to exam day</h2>
          <p>{fmtHours(planned)} planned across {plan.days.length} day{plan.days.length === 1 ? '' : 's'}, for {upcoming.length} exam{upcoming.length === 1 ? '' : 's'}.</p>
        </div>
        <button className="noprint" onClick={() => window.print()}>Print / Save PDF</button>
      </section>

      <div className="countdowns">
        {upcoming.map((s) => (
          <article key={s.id} className={`countcard ${daysBetween(today, s.examDate) <= 3 ? 'soon' : ''}`} style={{ '--c': byId[s.id].color }}>
            <strong>{daysBetween(today, s.examDate)}</strong>
            <span>day{daysBetween(today, s.examDate) === 1 ? '' : 's'} left</span>
            <b>{s.name}</b>
            <small>{fmtDate(s.examDate)} · {fmtHours(remainingHours(s))} to study</small>
            <div className="meter"><div style={{ width: percentOf(s) + '%' }} /></div>
          </article>
        ))}
      </div>

      <div className="plangrid">
        <section className="card">
          <div className="row">
            <h2>Day-by-day timetable</h2>
            <button className="missed small noprint" onClick={() => actions.endDay(false)}>Missed Today</button>
          </div>
          <ol className={`road ${version ? 'shuffle' : ''}`} key={version}>
            {plan.days.map((d, i) => {
              const exams = examsOn(addDays(d.date, 1))
              return (
                <li key={d.date} className={`${i === 0 ? 'now' : ''} ${exams.length ? 'eve' : ''}`} style={{ '--i': Math.min(i, 12) }}>
                  <time><b>{Number(d.date.slice(8))}</b><small>{fmtDate(d.date).split(',')[0]}</small></time>
                  <div className="daycard">
                    <div className="row">
                      <b>{i === 0 ? 'Today' : fmtDate(d.date)}</b>
                      <span className="muted">{fmtHours(hoursOn(d))}</span>
                    </div>
                    <div className="stack" aria-hidden="true">
                      {d.blocks.map((b) => <span key={b.id} style={{ width: `${(100 * b.hours) / Math.max(dailyHours, hoursOn(d))}%`, background: byId[b.id].color }} />)}
                    </div>
                    {d.blocks.map((b) => <span className="tag" key={b.id} style={{ '--c': byId[b.id].color }}>{byId[b.id].name} · {fmtHours(b.hours)}</span>)}
                    {d.blocks.length === 0 && <span className="muted">Free day. Revise or rest.</span>}
                    {exams.map((s) => <p className="examflag" key={s.id}>{s.name} exam tomorrow</p>)}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        <section className="card">
          <h2>Study heatmap</h2>
          <div className="heat">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <small key={d}>{d}</small>)}
            {Array.from({ length: offset }, (_, i) => <span key={'x' + i} />)}
            {calendar.map((date) => {
              const day = plan.days.find((d) => d.date === date)
              const hours = day ? hoursOn(day) : 0
              const exams = examsOn(date)
              const label = `${fmtDate(date)}: ${fmtHours(hours)} planned${exams.length ? `, ${exams.map((e) => e.name).join(', ')} exam` : ''}`
              return (
                <div key={date} className={`cell ${exams.length ? 'exam' : ''}`} title={label} aria-label={label}
                  style={{ '--heat': Math.round((70 * hours) / dailyHours) + '%' }}>
                  {Number(date.slice(8))}
                </div>
              )
            })}
          </div>
          <p className="muted">Darker means more study. A red border marks an exam.</p>
        </section>
      </div>
    </>
  )
}

export function Focus({ state, plan, byId, timer, focusId, setFocusId, logNow, notice }) {
  const open = state.subjects.filter((s) => s.examDate > state.today && remainingHours(s) > 0)
  const planned = plan.days[0]?.blocks[0]?.id
  const chosen = open.find((s) => s.id === focusId) || open.find((s) => s.id === planned) || open[0]
  const elapsed = timer.total - timer.left
  const focusing = timer.mode === 'focus'
  const mm = String(Math.floor(timer.left / 60)).padStart(2, '0')
  const ss = String(timer.left % 60).padStart(2, '0')
  const start = () => {
    if (!timer.running && focusing && chosen) setFocusId(chosen.id)
    timer.toggle()
  }
  return (
    <>
      {notice && !notice.bad && <div className="banner good" role="status">{notice.text}</div>}
      <section className="card glow center">
        <h2>{focusing ? 'Focus session' : 'Break time'}</h2>
        <div className="actions centered">
          {open.map((s) => (
            <button key={s.id} className={`small ${chosen?.id === s.id ? '' : 'ghost'}`} aria-pressed={chosen?.id === s.id} disabled={focusing && elapsed > 0} onClick={() => setFocusId(s.id)}>{s.name}</button>
          ))}
        </div>
        <Ring percent={(100 * timer.left) / timer.total} color={focusing ? 'var(--violet)' : 'var(--safe)'} size={260} label={`${mm} minutes ${ss} seconds left`}>
          <b className="clock">{mm}:{ss}</b><small>{chosen ? chosen.name : 'Nothing left to study'}</small>
        </Ring>
        <div className="actions centered">
          <button onClick={start}>{timer.running ? 'Pause' : 'Start'}</button>
          {focusing && elapsed >= 60 && chosen && <button className="done" onClick={() => logNow(chosen.id)}>✓ Log {Math.floor(elapsed / 60)} min now</button>}
          <button className="ghost" onClick={() => timer.reset()}>Reset</button>
          <button className="ghost" onClick={() => timer.reset(focusing ? 'break' : 'focus')}>Switch to {focusing ? 'break' : 'focus'}</button>
        </div>
        <p className="muted">Finished focus time is added to the subject's progress automatically.</p>
      </section>
      {focusedHours(state) > 0 && (
        <section className="card">
          <h2>Focused today · {fmtHours(focusedHours(state))}</h2>
          <ul className="blocks">
            {Object.entries(state.focused).filter(([id]) => byId[id]).map(([id, h]) => (
              <li key={id} style={{ borderColor: byId[id].color }}><span>{byId[id].name}</span><b>{fmtHours(h)}</b></li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

export function Progress({ state, byId, history }) {
  const { subjects } = state
  const total = subjects.reduce((n, s) => n + requiredHours(s), 0)
  const done = total - subjects.reduce((n, s) => n + remainingHours(s), 0)
  const overall = total ? Math.round((100 * done) / total) : 0
  const run = streak(history)
  const awards = badges(history, subjects, remainingHours)
  const won = awards.filter((b) => b.got).length
  const stats = [
    { icon: '🔥', value: run, label: 'day streak' },
    { icon: '⏱️', value: fmtHours(hoursDone(history)), label: 'studied on Done days' },
    { icon: '🔁', value: history.filter((h) => !h.completed).length, label: 'missed days replanned' },
  ]

  return (
    <>
      <section className="pagehero progresshero">
        <Ring percent={overall} color="var(--glow)" size={150} label={`${overall} percent of all study done`}><b>{overall}%</b></Ring>
        <div>
          <h2>{overall === 100 ? 'All revised!' : run ? 'You are on a roll' : 'Your journey starts today'}</h2>
          <p>{fmtHours(done)} done out of {fmtHours(total)} planned</p>
          <div className="herostats">
            {stats.map((x) => (
              <div key={x.label}><span aria-hidden="true">{x.icon}</span><b>{x.value}</b><small>{x.label}</small></div>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Subject by subject</h2>
        {!subjects.length && <p className="muted">Add a subject to see progress.</p>}
        <ul className="ptiles">
          {subjects.map((s, i) => (
            <li key={s.id} className="rise" style={{ '--c': byId[s.id].color, '--i': i }}>
              <div className="row"><b>{s.name}</b><strong>{percentOf(s)}%</strong></div>
              <div className="pbar"><div style={{ width: percentOf(s) + '%' }} /></div>
              <small className="muted">{fmtHours(requiredHours(s) - remainingHours(s))} done · {fmtHours(remainingHours(s))} left</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <div className="row"><h2>Achievements</h2><b>{won} of {awards.length}</b></div>
        <div className="medals">
          {awards.map((b, i) => (
            <div key={b.name} className={`medal rise ${b.got ? 'got' : ''}`} style={{ '--i': i }}>
              <span aria-hidden="true">{b.icon}</span>
              <b>{b.name}</b>
              <small>{b.got ? 'Unlocked' : `🔒 ${b.hint}`}</small>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
