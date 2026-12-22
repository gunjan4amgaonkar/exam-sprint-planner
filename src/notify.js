import { daysBetween, remainingHours } from './planner.js'

export const canNotify = () => 'Notification' in window

// Returns true if the notification was shown
export async function show(title, body) {
  if (!canNotify() || Notification.permission !== 'granted') return false
  try {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.register('/sw.js')
      const worker = await navigator.serviceWorker.ready
      await worker.showNotification(title, { body, tag: title })
    } else new Notification(title, { body })
    return true
  } catch {
    return false
  }
}

// "Next exam: DBMS in 4 days" and one line per subject
export function examReminder(subjects, today) {
  const upcoming = subjects.filter((s) => s.examDate > today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  if (!upcoming.length) return null
  const when = (s) => {
    const n = daysBetween(today, s.examDate)
    return n === 1 ? 'tomorrow' : `in ${n} days`
  }
  const lines = upcoming.slice(0, 4).map((s) => {
    const hours = Math.round(remainingHours(s) * 10) / 10
    return `${s.name}: ${when(s)}, ${hours ? `${hours}h to study` : 'fully revised'}`
  })
  if (upcoming.length > 4) lines.push(`and ${upcoming.length - 4} more`)
  return { title: `Next exam: ${upcoming[0].name} ${when(upcoming[0])}`, body: lines.join('\n') }
}

// Browsers only allow sound after a click, so prepare it when Start is pressed
let audio
export function unlockSound() {
  try {
    audio ||= new AudioContext()
    audio.resume()
  } catch { /* no sound available */ }
}
export function beep() {
  if (!audio) return
  ;[0, 0.25, 0.5].forEach((at) => {
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = 880
    volume.gain.setValueAtTime(0.2, audio.currentTime + at)
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + 0.2)
    tone.connect(volume).connect(audio.destination)
    tone.start(audio.currentTime + at)
    tone.stop(audio.currentTime + at + 0.2)
  })
}
