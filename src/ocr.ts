import { createWorker, OEM, PSM, type Worker } from 'tesseract.js'

export function createReader(onProgress: (message: string) => void) {
  const assets = new URL('ocr/', document.baseURI).href
  // Tesseract reports some startup failures only through errorHandler.
  return new Promise<Worker>((resolve, reject) => {
    createWorker('rus+eng', OEM.LSTM_ONLY, {
      errorHandler: reject,
      workerPath: assets + 'worker.min.js',
      corePath: assets,
      langPath: assets,
      logger: update => onProgress(update.status === 'recognizing text'
        ? `Распознавание · ${Math.round(update.progress * 100)}%`
        : 'Загрузка движка и словарей…'),
    }).then(resolve, reject)
  })
}

export async function readRegion(worker: Awaited<ReturnType<typeof createReader>>, canvas: HTMLCanvasElement, field: 'name' | 'price') {
  await worker.setParameters({
    tessedit_pageseg_mode: field === 'price' ? PSM.SINGLE_LINE : PSM.SINGLE_BLOCK,
    // Preserve currency separators and competing prices so the user can correct ambiguous output.
    tessedit_char_whitelist: '',
  })
  return (await worker.recognize(canvas)).data.text.trim()
}
