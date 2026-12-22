import { cleanImage } from './cleanImage.js'

// Turns a photo, PDF or text file into plain text, entirely inside the browser.
// The heavy libraries are only downloaded when a file is actually uploaded.
async function readImage(image, onProgress) {
  const { createWorker } = await import('tesseract.js')
  const base = new URL('/ocr/', location.origin).href
  const worker = await createWorker('eng', 1, {
    workerPath: base + 'worker.min.js',
    corePath: base + 'tesseract-core-simd-lstm.wasm.js',
    langPath: base.slice(0, -1),
    logger: (m) => m.status === 'recognizing text' && onProgress(Math.round(m.progress * 100)),
  })
  try {
    await worker.setParameters({ tessedit_pageseg_mode: '6' }) // keep each table row on one line
    return (await worker.recognize(await cleanImage(image))).data.text
  } finally {
    await worker.terminate()
  }
}

async function readPdf(file, onProgress) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
  const doc = await task.promise
  try {
    let text = ''
    for (let n = 1; n <= Math.min(doc.numPages, 5); n++) {
      const page = await doc.getPage(n)
      const rows = new Map() // pieces of text at the same height belong to one line
      for (const item of (await page.getTextContent()).items) {
        if (!item.str?.trim()) continue
        const y = Math.round(item.transform[5] / 4)
        rows.set(y, [...(rows.get(y) || []), item])
      }
      let lines = [...rows.entries()]
        .sort((a, b) => b[0] - a[0])
        .map(([, items]) => items.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str).join(' '))
        .join('\n')
      if (!lines) { // a scanned page: read it as a picture
        const viewport = page.getViewport({ scale: 2 })
        const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height })
        await page.render({ canvas, viewport }).promise
        lines = await readImage(canvas, onProgress)
      }
      text += lines + '\n'
    }
    return text
  } finally {
    await task.destroy()
  }
}

export async function readTimetableFile(file, onProgress = () => {}) {
  if (file.type.startsWith('image/')) return readImage(file, onProgress)
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return readPdf(file, onProgress)
  if (file.type.startsWith('text/') || /\.(txt|csv)$/i.test(file.name)) return file.text()
  throw new Error('unsupported')
}
