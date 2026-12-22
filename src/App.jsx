import { useEffect, useRef, useState } from 'react'
import { addDays, buildPlan, daysBetween, finishDay, focusedHours, logFocus, recoveryHours, remainingHours, requiredHours, riskReport, todayISO } from './planner.js'
import { Confetti, usePomodoro } from './Effects.jsx'
import Icon from './Icons.jsx'
import Intro from './Intro.jsx'
import Bell from './Bell.jsx'
import { beep, canNotify, examReminder, show, unlockSound } from './notify.js'
import { EmptyState, Focus, Home, Plan, Progress, Subjects, fmtDate } from './views.jsx'

const KEY = 'exam-sprint-v1'
const HISTORY = 'exam-sprint-history'
const THEME = 'exam-sprint-theme'
const REMIND = 'exam-sprint-remind'
const REMINDED = 'exam-sprint-reminded'
const COLORS = ['#818cf8', '#c084fc', '#22d3ee', '#f472b6', '#60a5fa', '#fb923c']
const PAGES = [['home', 'Dashboard'], ['subjects', 'Subjects'], ['plan', 'Plan'], ['focus', 'Focus'], ['progress', 'Progress']]

const empty = () => ({ subjects: [], dailyHours: 3, today: todayISO() })
const sample = () => {
  const today = todayISO()
  const make = (id, name, inDays, difficulty) => ({ id, name, examDate: addDays(today, inDays), difficulty, hours: '', done: 0 })
  return { today, dailyHours: 4, subjects: [make('a', 'DBMS', 4, 4), make('b', 'Data Structures', 7, 5), make('c', 'Mathematics', 10, 4)] }
}
const read = (key, fallback, valid) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return valid(saved) ? saved : fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ }
}
const pageFromHash = () => (PAGES.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'home')

export default function App() {
  const [state, setState] = useState(() => read(KEY, empty(), (s) => Array.isArray(s?.subjects)))
  const [history, setHistory] = useState(() => read(HISTORY, [], Array.isArray))
  const [theme, setTheme] = useState(() => read(THEME, 'dark', (t) => t === 'dark' || t === 'light'))
  const [page, setPage] = useState(pageFromHash)
  const [notice, setNotice] = useState(null)
  const [report, setReport] = useState(null)
  const [burst, setBurst] = useState(0)
  const [shake, setShake] = useState(false)
  const timer = usePomodoro()
  const [focusId, setFocusId] = useState('')
  const counted = useRef(0)
  const [remind, setRemind] = useState(() => read(REMIND, false, (v) => typeof v === 'boolean') && canNotify() && Notification.permission === 'granted')
  const [remindNote, setRemindNote] = useState('')
  const [clock, setClock] = useState(todayISO)
  const [entrance, setEntrance] = useState('entry-wait')
  const [version, setVersion] = useState(0)
  const [healed, setHealed] = useState([])
  const closeReport = () => { setReport(null); setVersion((v) => v + 1) }

  // A finished focus round adds its 25 minutes to the chosen subject
  useEffect(() => {
    if (timer.rounds <= counted.current) return
    counted.current = timer.rounds
    beep()
    if (remind) show('Focus session done', 'Great work. Take a 5 minute break.')
    const subject = state.subjects.find((s) => s.id === focusId)
    if (!subject) return
    setState((s) => logFocus(s, focusId, 25 / 60))
    setNotice({ text: `25 min of ${subject.name} added to your progress.` })
    setBurst(Date.now())
  }, [timer.rounds])
  // Notice when the date changes while the app stays open
  useEffect(() => {
    const t = setInterval(() => setClock(todayISO()), 60000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => write(REMIND, remind), [remind])
  // One exam reminder a day
  useEffect(() => {
    const day = clock > state.today ? clock : state.today
    const message = remind && examReminder(state.subjects, day)
    if (!message || read(REMINDED, '', (v) => typeof v === 'string') === clock) return
    write(REMINDED, clock)
    show(message.title, message.body)
  }, [remind, clock, state.subjects])
  useEffect(() => write(KEY, state), [state])
  useEffect(() => write(HISTORY, history), [history])
  useEffect(() => { document.documentElement.dataset.theme = theme; write(THEME, theme) }, [theme])
  useEffect(() => {
    const onHash = () => { setPage(pageFromHash()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (entrance !== 'entry-play') return
    const t = setTimeout(() => setEntrance('entry-over'), 2200)
    return () => clearTimeout(t)
  }, [entrance])
  useEffect(() => {
    if (!healed.length) return
    const t = setTimeout(() => setHealed([]), 2600)
    return () => clearTimeout(t)
  }, [healed])
  useEffect(() => {
    if (!burst) return
    const t = setTimeout(() => setBurst(0), 2600)
    return () => clearTimeout(t)
  }, [burst])
  useEffect(() => {
    if (!shake) return
    const t = setTimeout(() => setShake(false), 500)
    return () => clearTimeout(t)
  }, [shake])

  const { subjects, dailyHours, today } = state
  const used = focusedHours(state)
  const plan = buildPlan(subjects, dailyHours, today, used)
  const risks = riskReport(subjects, dailyHours, today, used)
  const recovery = recoveryHours(subjects, dailyHours, today, used)
  const byId = Object.fromEntries(subjects.map((s, i) => [s.id, { ...s, color: COLORS[i % COLORS.length] }]))
  const alert = risks.some((r) => r.status === 'At Risk')

  const nextExam = subjects.filter((x) => x.examDate > today).sort((x, y) => x.examDate.localeCompare(y.examDate))[0]

  const change = (patch) => { setState({ ...state, ...patch }); setNotice(null) }
  const clear = (next) => { setState(next); setHistory([]); setNotice(null); setReport(null); timer.reset('focus') }

  const actions = {
    setSubjects: (list) => change({ subjects: list }),
    setDaily: (h) => change({ dailyHours: h }),
    applyRecovery: () => {
      setHealed(risks.filter((r) => r.status === 'At Risk').map((r) => r.id))
      change({ dailyHours: recovery })
      setNotice({ text: 'Recovery plan applied.' })
      closeReport()
    },
    endDay: (completed) => {
      const next = finishDay(state, completed)
      setState(next)
      const focused = Object.entries(state.focused || {}).map(([id, hours]) => ({ id, hours }))
      setHistory([...history, { date: today, completed, blocks: [...(plan.days[0]?.blocks || []), ...focused] }])
      if (completed) {
        setBurst(Date.now())
        setNotice({ text: 'Day completed. Nice work!' })
      } else {
        const after = riskReport(next.subjects, next.dailyHours, next.today)
        setShake(true)
        setNotice({ bad: true, text: 'Missed day recorded. Your plan was recalculated.' })
        setReport({
          rows: after.map((r) => ({ id: r.id, name: byId[r.id].name, before: risks.find((x) => x.id === r.id).status, after: r.status, short: r.short })),
          recovery: recoveryHours(next.subjects, next.dailyHours, next.today),
        })
      }
    },
  }
  const toggleReminders = async () => {
    if (remind) { setRemind(false); setRemindNote('Reminders turned off.'); return }
    if (!canNotify()) return setRemindNote('This browser does not support notifications.')
    if ((await Notification.requestPermission()) !== 'granted') return setRemindNote('Notifications are blocked. Allow them for this site in your browser settings.')
    const message = examReminder(subjects, clock > today ? clock : today)
    const sent = await show(message?.title || 'Reminders are on', message?.body || 'Add a subject to get exam countdowns.')
    if (!sent) return setRemindNote('Could not show a notification on this device.')
    write(REMINDED, message ? clock : '')
    setRemind(true)
    setRemindNote('Reminders on. You will see your exam countdown once a day while REVIZE is open.')
  }
  const loadSample = () => {
    if (!subjects.length || window.confirm('Replace your data with sample data?')) { clear(sample()); location.hash = 'home' }
  }

  const needsData = !subjects.length && (page === 'home' || page === 'plan' || page === 'focus')
  // Stop early and keep the time already studied
  const logNow = (id) => {
    const hours = (timer.total - timer.left) / 3600
    const name = byId[id].name
    setState((s) => logFocus(s, id, hours))
    setNotice({ text: `${Math.round(hours * 60)} min of ${name} added to your progress.` })
    timer.reset('focus')
  }
  const shared = { state, plan, risks, byId, actions, version, healed }

  return (
    <div className={`shell ${alert ? 'alert' : ''} ${entrance}`} data-page={page}>
      <Intro onDone={() => setEntrance((e) => (e === 'entry-wait' ? 'entry-play' : e))} />
      <div className="aurora" aria-hidden="true">
        <i /><i /><i /><i />
        {['subjects', 'plan', 'focus', 'bolt', 'progress', 'subjects', 'plan', 'focus', 'bolt', 'progress'].map((name, i) => (
          <span className="floater" key={i} style={{ '--i': i }}><Icon name={name} size={20 + (i % 3) * 10} /></span>
        ))}
      </div>
      {burst > 0 && <Confetti id={burst} />}

      <nav aria-label="Main">
        <div className="brand">
          <span className="logo"><Icon name="bolt" size={20} /></span>
          <div><b>REVIZE</b><small>Plans that adapt</small></div>
        </div>
        {PAGES.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>
            <span className="navicon"><Icon name={id} /></span>{label}
          </a>
        ))}
        {nextExam && (
          <div className="sidecard">
            <small>Next exam</small>
            <strong>{daysBetween(today, nextExam.examDate)}<span> day{daysBetween(today, nextExam.examDate) === 1 ? '' : 's'}</span></strong>
            <p>{nextExam.name}</p>
            <div className="meter"><div style={{ width: `${(100 * (requiredHours(nextExam) - remainingHours(nextExam))) / requiredHours(nextExam)}%` }} /></div>
          </div>
        )}
      </nav>

      <main className={shake ? 'shake' : ''}>
        <header>
          <div>
            <h1>REVIZE</h1>
            <p className="muted">{new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'} · Planner date: <b>{fmtDate(today)}</b></p>
          </div>
          <div className="actions noprint">
            <button className="ghost small" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={15} /> {theme === 'dark' ? 'Light' : 'Dark'}</button>
            <Bell subjects={subjects} today={clock > today ? clock : today} risks={risks} byId={byId} remind={remind} onToggle={toggleReminders} />
            <button className="ghost small" onClick={loadSample}>Load sample data</button>
            <button className="ghost small" onClick={() => window.confirm('Delete all subjects and progress?') && clear(empty())}>Reset</button>
          </div>
        </header>
        {remindNote && <button type="button" className="banner good" onClick={() => setRemindNote('')}>{remindNote} ✕</button>}
        {page !== 'focus' && timer.running && <a className="banner good" href="#focus">Focus timer running · {Math.ceil(timer.left / 60)} min left</a>}

        {needsData ? <EmptyState onSample={loadSample} />
          : page === 'subjects' ? <Subjects {...shared} />
          : page === 'plan' ? <Plan {...shared} />
          : page === 'focus' ? <Focus {...shared} timer={{ ...timer, toggle: () => { unlockSound(); timer.toggle() } }} focusId={focusId} setFocusId={setFocusId} logNow={logNow} notice={notice} />
          : page === 'progress' ? <Progress {...shared} history={history} />
          : <Home {...shared} recovery={recovery} notice={notice} />}
      </main>

      {report && (
        <div className="overlay" onClick={closeReport} onKeyDown={(e) => e.key === 'Escape' && closeReport()}>
          <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="report" onClick={(e) => e.stopPropagation()}>
            <h2 id="report">Plan recalculated</h2>
            <ul className="legend">
              {report.rows.map((r) => (
                <li key={r.id}>
                  <b>{r.name}</b>
                  <span><span className={`badge ${r.before.replace(' ', '-')}`}>{r.before}</span> → <span className={`badge ${r.after.replace(' ', '-')}`}>{r.after}</span></span>
                </li>
              ))}
            </ul>
            <p>{report.recovery ? `Study ${report.recovery}h a day to make everything fit again.` : report.rows.some((r) => r.after === 'At Risk') ? 'Reduce the hours for a subject, because the work cannot fit.' : 'Everything still fits. No extra time needed.'}</p>
            <div className="actions">
              {report.recovery && <button onClick={actions.applyRecovery}>Apply recovery</button>}
              <button className="ghost" autoFocus onClick={closeReport}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
