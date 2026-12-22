import { useEffect, useState } from 'react'
import Icon from './Icons.jsx'
import './intro.css'

/* ============================================================================
   REVIZE START-UP ANIMATION
   ----------------------------------------------------------------------------
   The story it tells in about 5 seconds:
     1. "chaos"  - study blocks are scattered everywhere, red, no plan
     2. "sort"   - a flash, and every block flies into a neat weekly calendar
     3. "brand"  - the calendar collapses into the REVIZE logo and name
     4. "out"    - a circle closes and the real app appears behind it

   EVERYTHING YOU ARE LIKELY TO EDIT IS IN THE "CONFIG" BLOCK BELOW.
   Colours, sizes and motion curves live at the top of intro.css.
   ========================================================================== */

const CONFIG = {
  // --- TEXT ---------------------------------------------------------------
  name: 'REVIZE',                                   // big brand name (any length)
  tagline: "Your exams don't wait. Your study plan adapts.",
  chaosText: ['3 exams. 10 days.', 'No plan.'],     // shown in scene 1 (one entry per line)
  sortText: ['Every hour, placed.', 'Day by day.'], // shown in scene 2
  skipText: 'Tap to skip',

  // --- TIMING (milliseconds, 1000 = 1 second) -----------------------------
  // Make a number bigger to hold that scene longer, smaller to speed it up.
  scenes: {
    chaos: 1600,
    sort: 2300,
    brand: 2000,
    out: 700,
  },

  // --- THE STUDY BLOCKS ---------------------------------------------------
  // One entry per subject. "blocks" = how many tiles that subject gets.
  // The total should fill whole rows (columns x rows), e.g. 7 x 3 = 21.
  subjects: [
    { name: 'DBMS', color: '#22d3ee', blocks: 8 },
    { name: 'Data Structures', color: '#a855f7', blocks: 7 },
    { name: 'Mathematics', color: '#fbbf24', blocks: 6 },
  ],
  columns: 7,                                        // tiles per row
  dayLabels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],    // one per column ([] hides them)

  // --- BEHAVIOUR ----------------------------------------------------------
  scatterSeed: 7,              // change this number for a different "mess" layout
  playOncePerSession: false,   // true = show only the first time the tab opens
}

// Scenes play in this order. Remove a name to cut that scene completely.
const ORDER = ['chaos', 'sort', 'brand', 'out']

/* ---------------------------------------------------------------------------
   Helpers (you normally do not need to touch anything below this line)
   ------------------------------------------------------------------------ */

const SEEN_KEY = 'revize-intro-seen'
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Should the animation play at all?
function shouldPlay() {
  if (reduced()) return false // respect "reduce motion" system setting
  if (!CONFIG.playOncePerSession) return true
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return false
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch { /* storage blocked: just play */ }
  return true
}

// Repeatable "random" numbers between 0 and 1, so the mess looks the same every run.
function seededRandom(seed) {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

// Build the list of tiles: where each one starts (scattered) and where it lands (grid).
function makeTiles() {
  const rand = seededRandom(CONFIG.scatterSeed)
  const left = CONFIG.subjects.map((s) => s.blocks)
  const total = left.reduce((a, b) => a + b, 0)
  const rows = Math.ceil(total / CONFIG.columns)
  const tiles = []
  // Deal the subjects out in turn so the calendar looks like a mixed study plan.
  for (let turn = 0; tiles.length < total; turn++) {
    const who = turn % CONFIG.subjects.length
    if (!left[who]) continue
    left[who]--
    const i = tiles.length
    tiles.push({
      color: CONFIG.subjects[who].color,
      // Scattered start: position in % of the screen, plus a random tilt and size.
      messX: rand() * 84 - 42,
      messY: rand() * 76 - 38,
      messTilt: rand() * 240 - 120,
      messSize: 0.7 + rand() * 0.9,
      // Calendar slot: column and row counted from the centre of the grid.
      gridX: (i % CONFIG.columns) - (CONFIG.columns - 1) / 2,
      gridY: Math.floor(i / CONFIG.columns) - (rows - 1) / 2,
    })
  }
  return { tiles, rows }
}

const { tiles: TILES, rows: ROWS } = makeTiles()

/* ---------------------------------------------------------------------------
   The component
   ------------------------------------------------------------------------ */

export default function Intro({ onDone }) {
  // "scene" is the name of the scene on screen now; "done" means finished.
  const [scene, setScene] = useState(() => (shouldPlay() ? ORDER[0] : 'done'))

  // Scene clock: wait for the current scene's time, then move to the next one.
  useEffect(() => {
    // Tell the app to start its own entrance while the circle closes.
    if (scene === 'out' || scene === 'done') onDone()
    if (scene === 'done') return
    const next = ORDER[ORDER.indexOf(scene) + 1] || 'done'
    const t = setTimeout(() => setScene(next), CONFIG.scenes[scene])
    return () => clearTimeout(t)
  }, [scene])

  // Any click or key press jumps straight to the closing scene.
  const skip = () => setScene((s) => (s === 'done' ? s : 'out'))
  useEffect(() => {
    window.addEventListener('keydown', skip)
    return () => window.removeEventListener('keydown', skip)
  }, [])

  if (scene === 'done') return null

  const brandOn = scene === 'brand' || scene === 'out'
  const lines = scene === 'chaos' ? CONFIG.chaosText : scene === 'sort' ? CONFIG.sortText : null

  return (
    <div
      className="rz-intro noprint"
      data-scene={scene}
      onClick={skip}
      style={{ '--rz-rows': ROWS, '--rz-out': CONFIG.scenes.out + 'ms' }}
    >
      {/* White flash at the moment the blocks get sorted */}
      {scene === 'sort' && <div className="rz-flash" aria-hidden="true" />}

      {/* The study blocks + weekday letters */}
      <div className="rz-field" aria-hidden="true">
        <div className="rz-days">
          {CONFIG.dayLabels.map((d, i) => <span key={i} style={{ '--i': i }}>{d}</span>)}
        </div>
        {TILES.map((t, i) => (
          <div
            key={i}
            className="rz-tile"
            style={{
              '--i': i, '--c': t.color,
              '--mx': t.messX + 'vw', '--my': t.messY + 'vh', '--mr': t.messTilt + 'deg', '--ms': t.messSize,
              '--gx': t.gridX, '--gy': t.gridY,
            }}
          >
            <i />
          </div>
        ))}
      </div>

      {/* Headline for scenes 1 and 2 (key = scene, so it re-animates on change) */}
      {lines && (
        <div className="rz-headline" key={scene}>
          {lines.map((line, i) => <p key={i} style={{ '--i': i }}>{line}</p>)}
          {scene === 'sort' && (
            <ul className="rz-legend">
              {CONFIG.subjects.map((s) => <li key={s.name} style={{ '--c': s.color }}>{s.name}</li>)}
            </ul>
          )}
        </div>
      )}

      {/* Logo, name and tagline for the last scenes */}
      {brandOn && (
        <div className="rz-brand">
          <div className="rz-logo">
            <span className="rz-wave" /><span className="rz-wave" />
            <Icon name="bolt" size={48} />
          </div>
          <p className="rz-name" aria-label={CONFIG.name}>
            {CONFIG.name.split('').map((c, i) => <b key={i} aria-hidden="true" style={{ '--i': i }}>{c}</b>)}
          </p>
          <p className="rz-tag">{CONFIG.tagline}</p>
        </div>
      )}

      <small className="rz-skip">{CONFIG.skipText}</small>
    </div>
  )
}
