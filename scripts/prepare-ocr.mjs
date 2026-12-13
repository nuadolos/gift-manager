import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const output = 'public/ocr'
await mkdir(output, { recursive: true })
const assets = [
  ['tesseract.js/dist', 'worker.min.js'],
  ['tesseract.js/dist', 'worker.min.js.LICENSE.txt'],
  ['tesseract.js', 'LICENSE.md'],
  ['tesseract.js-core', 'LICENSE'],
  ...['', '-simd', '-relaxedsimd'].map(variant => ['tesseract.js-core', `tesseract-core${variant}-lstm.wasm.js`]),
  ...['rus', 'eng'].map(lang => [`@tesseract.js-data/${lang}/4.0.0_best_int`, `${lang}.traineddata.gz`]),
]
await Promise.all(assets.map(([directory, file]) =>
  copyFile(join('node_modules', directory, file), join(output, file))))
