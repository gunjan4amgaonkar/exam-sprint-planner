import { useEffect, useState } from 'react'
import Icon from './Icons.jsx'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Start-up animation. Any click or key press skips it.
export default function Intro({ onDone }) {
  const [show, setShow] = useState(() => !reduced())

  useEffect(() => {
    if (!show) return onDone()
    const hide = () => setShow(false)
    const t = setTimeout(hide, 2600)
    window.addEventListener('keydown', hide)
    return () => { clearTimeout(t); window.removeEventListener('keydown', hide) }
  }, [show])

  if (!show) return null
  return (
    <div className="intro noprint" onClick={() => setShow(false)}>
      <div className="introgrid" aria-hidden="true">
        {Array.from({ length: 21 }, (_, i) => <span key={i} style={{ '--i': i }} />)}
      </div>
      <div className="intrologo"><Icon name="bolt" size={44} /></div>
      <p className="introname" aria-label="REVIZE">
        {'REVIZE'.split('').map((c, i) => <b key={i} aria-hidden="true" style={{ '--i': i }}>{c}</b>)}
      </p>
      <p className="introtag">Your exams don't wait. Your study plan adapts.</p>
      <small>Tap to skip</small>
    </div>
  )
}
