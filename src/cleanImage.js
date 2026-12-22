// Prepares a photo for reading: enlarge, make it black on white, and erase table
// borders, which otherwise stop the text reader from seeing the words.
export async function cleanImage(source) {
  const picture = source instanceof HTMLCanvasElement ? source : await createImageBitmap(source)
  const scale = Math.min(3, 2200 / picture.width)
  const w = Math.round(picture.width * scale)
  const h = Math.round(picture.height * scale)
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(picture, 0, 0, w, h)
  const image = ctx.getImageData(0, 0, w, h)
  const px = image.data

  const gray = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) gray[i] = (px[i * 4] * 3 + px[i * 4 + 1] * 6 + px[i * 4 + 2]) / 10

  // A pixel is ink if it is clearly darker than its surroundings (copes with shadows)
  const sum = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) {
    for (let x = 0, row = 0; x < w; x++) {
      row += gray[y * w + x]
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row
    }
  }
  const R = 25
  const ink = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1)
      const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1)
      const total = sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]
      ink[y * w + x] = gray[y * w + x] < (total / ((x1 - x0) * (y1 - y0))) * 0.85 ? 1 : 0
    }
  }

  // Any unbroken run longer than a letter is a border line
  const LONG = 70
  const line = new Uint8Array(w * h)
  const sweep = (outer, inner, at) => {
    for (let a = 0; a < outer; a++) {
      let start = 0
      for (let b = 0; b <= inner; b++) {
        if (b < inner && ink[at(a, b)]) continue
        if (b - start > LONG) for (let k = start; k < b; k++) line[at(a, k)] = 1
        start = b + 1
      }
    }
  }
  sweep(h, w, (y, x) => y * w + x)
  sweep(w, h, (x, y) => y * w + x)

  for (let i = 0; i < w * h; i++) {
    const v = ink[i] && !line[i] ? 0 : 255
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v
    px[i * 4 + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
