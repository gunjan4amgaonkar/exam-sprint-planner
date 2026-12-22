// Finds "subject + exam date" pairs in the text of a timetable.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
const DATES = [
  // 2026-12-26
  { re: /\b(20\d\d)-(\d{1,2})-(\d{1,2})\b/i, read: (m) => [m[3], m[2], m[1]] },
  // 26/12/2026, 26-12, 26.12.26 (day first, as written in India)
  { re: /\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](20\d\d|\d\d))?\b(?![:/.-]\d)/, read: (m) => [m[1], m[2], m[3]] },
  // 26 Dec 2026, 26th December, 26-Dec-26
  { re: new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s-]*${MONTH}\\b\\.?(?:[\\s,'-]*(20\\d\\d|\\d\\d)\\b(?![:.]\\d))?`, 'i'), read: (m) => [m[1], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[3]] },
  // Dec 26, 2026
  { re: new RegExp(`\\b${MONTH}\\b\\.?[\\s-]*(\\d{1,2})(?:st|nd|rd|th)?\\b(?![:.]\\d)(?:[\\s,'-]*(20\\d\\d)\\b)?`, 'i'), read: (m) => [m[2], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[3]] },
]

const toISO = (day, month, year) => {
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === Number(day) ? d.toISOString().slice(0, 10) : null
}

// Without a year, the date means the next time it comes round
function resolve([day, month, year], today) {
  if (year) return toISO(Number(day), Number(month), Number(year) < 100 ? 2000 + Number(year) : Number(year))
  const thisYear = Number(today.slice(0, 4))
  const first = toISO(Number(day), Number(month), thisYear)
  return first && first > today ? first : toISO(Number(day), Number(month), thisYear + 1)
}

// Strip everything from a line that is not part of the subject name
const cleanName = (text) =>
  text
    .replace(/\b\d{1,2}([:.]\d{2})?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/gi, ' ')
    .replace(/\b\d{1,2}[:.]\d{2}\b/g, ' ')
    .replace(/\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b\.?/gi, ' ')
    .replace(/\b(date|time|subject( name| code)?|paper|exam(ination)?|to)\b\s*[:-]?/gi, ' ')
    .replace(/\b[A-Z]{2,4}[ -]?\d{3,}[A-Z]?\b/g, ' ') // subject codes like IT301
    .replace(/[|_[\]{}()<>=*•:;,"–—]+/g, ' ')
    .replace(/^[^a-z]+/i, '') // serial numbers and stray marks
    .replace(/\bI[Il]{1,2}\b/g, (roman) => 'I'.repeat(roman.length)) // II and III are often misread
    .replace(/[\s.\-/&]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()

export function parseTimetable(text, today) {
  const found = []
  let spare = '' // a name on its own line, waiting for its date
  for (const line of String(text).split(/\r?\n/)) {
    let date = null
    let rest = line
    for (const { re, read } of DATES) {
      const match = rest.match(re)
      if (!match) continue
      date = resolve(read(match), today)
      if (date) { rest = rest.replace(match[0], ' '); break }
    }
    const name = cleanName(rest)
    const usable = /[a-z]{2}/i.test(name) && name.length <= 60
    if (!date) { spare = usable ? name : ''; continue }
    const subject = usable ? name : spare
    spare = ''
    if (subject && !found.some((f) => f.name.toLowerCase() === subject.toLowerCase())) found.push({ name: subject, examDate: date })
  }
  return found
}
