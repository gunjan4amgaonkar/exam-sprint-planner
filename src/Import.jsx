import { useState } from 'react'
import { parseTimetable } from './timetable.js'
import { readTimetableFile } from './readFile.js'

// Upload or paste a timetable, check what was found, then add it all at once.
export default function Import({ subjects, today, onAdd }) {
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [text, setText] = useState('')
  const [rows, setRows] = useState([])

  const exists = (name) => subjects.some((s) => s.name.toLowerCase() === name.trim().toLowerCase())
  const review = (source) => {
    const found = parseTimetable(source, today)
    setRows(found.map((f) => ({ ...f, difficulty: 3, use: f.examDate > today && !exists(f.name) })))
    setMessage(found.length ? '' : 'No subject and date pairs found. Try a clearer photo, or type them below, one per line.')
  }

  const upload = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setRows([]); setMessage(''); setBusy('Reading your timetable…')
    try {
      const read = await readTimetableFile(file, (p) => setBusy(`Reading your timetable… ${p}%`))
      setText(read.trim())
      review(read)
    } catch (error) {
      setMessage(error.message === 'unsupported' ? 'Use a photo, PDF, TXT or CSV file.' : 'Could not read that file. Paste the text below instead.')
    }
    setBusy('')
  }

  const update = (i, patch) => setRows(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)))
  const valid = (r) => r.use && r.name.trim() && r.examDate > today && !exists(r.name)
  const ready = rows.filter(valid).filter((r, i, all) => all.findIndex((x) => x.name.trim().toLowerCase() === r.name.trim().toLowerCase()) === i)

  const add = () => {
    onAdd(ready.map((r, i) => ({ id: `${Date.now()}-${i}`, name: r.name.trim(), examDate: r.examDate, difficulty: r.difficulty, hours: '', done: 0 })))
    setRows([]); setText('')
    setMessage(`✓ Added ${ready.length} subject${ready.length === 1 ? '' : 's'}. Your plan is ready.`)
  }

  return (
    <section className="card importbox">
      <h2>📤 Upload your timetable</h2>
      <p className="muted">A photo, screenshot, PDF or text file. It is read on your device and never uploaded to a server.</p>
      <label className={`dropzone ${busy ? 'busy' : ''}`}>
        <input type="file" accept="image/*,.pdf,.txt,.csv" onChange={upload} disabled={!!busy} />
        <b>{busy || 'Choose timetable file'}</b>
      </label>

      <details>
        <summary>Or paste the text</summary>
        <textarea rows="5" value={text} onChange={(e) => setText(e.target.value)} placeholder={'DBMS - 26/12\nData Structures - 29 Dec\nMathematics - 01/01'} aria-label="Timetable text" />
        <button type="button" className="small" onClick={() => review(text)} disabled={!text.trim()}>Find subjects</button>
      </details>

      {message && <p role="status">{message}</p>}
      {rows.length > 0 && (
        <>
          <b>Check these before adding</b>
          <ul className="importrows">
            {rows.map((r, i) => (
              <li key={i} className={valid(r) ? '' : 'off'}>
                <input type="checkbox" checked={r.use} onChange={(e) => update(i, { use: e.target.checked })} aria-label={`Include ${r.name}`} />
                <input value={r.name} onChange={(e) => update(i, { name: e.target.value })} aria-label="Subject name" />
                <input type="date" value={r.examDate} onChange={(e) => update(i, { examDate: e.target.value })} aria-label="Exam date" />
                <select value={r.difficulty} onChange={(e) => update(i, { difficulty: Number(e.target.value) })} aria-label="Difficulty">
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Difficulty {n}</option>)}
                </select>
                {exists(r.name) ? <small>Already added</small> : r.examDate <= today && <small>Date has passed</small>}
              </li>
            ))}
          </ul>
          <button type="button" onClick={add} disabled={!ready.length}>Add {ready.length} subject{ready.length === 1 ? '' : 's'}</button>
        </>
      )}
    </section>
  )
}
