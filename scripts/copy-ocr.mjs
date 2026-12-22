// Copies the text-reading (OCR) files into public/ so the app serves them itself.
import { copyFileSync, mkdirSync } from 'node:fs'

mkdirSync('public/ocr', { recursive: true })
for (const file of [
  'node_modules/tesseract.js/dist/worker.min.js',
  'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
]) copyFileSync(file, `public/ocr/${file.split('/').pop()}`)
