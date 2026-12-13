import { inputMoney, parseMoney } from './model'

export interface ImportFields {
  name?: string
  price?: string
  photo?: Blob
}

export interface Region { x: number, y: number, width: number, height: number }

export function recognizedPrice(text: string): string | undefined {
  const amount = parseMoney(text.trim().replace(/\s*(?:руб|[₽рp])\.?$/iu, ''))
  return amount === null ? undefined : inputMoney(amount)
}

export function cropImage(image: HTMLImageElement, rect: Region, scale: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(rect.width * scale))
  canvas.height = Math.max(1, Math.round(rect.height * scale))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function makeGiftPhoto(image: HTMLImageElement, rect: Region): Promise<Blob> {
  const canvas = cropImage(image, rect, Math.min(1, 1600 / Math.max(rect.width, rect.height)))
  return new Promise((resolve, reject) => canvas.toBlob(blob =>
    blob ? resolve(blob) : reject(new Error('Не удалось вырезать фото')), 'image/jpeg', 0.84))
}

export function textCrop(image: HTMLImageElement, rect: Region) {
  const canvas = cropImage(image, rect, Math.min(1.6, 2500 / Math.max(rect.width, rect.height)))
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = pixels.data
  const dark = Math.max(data[0], data[1], data[2]) < 128
  for (let i = 0; i < data.length; i += 4) {
    const brightness = Math.max(data[i], data[i + 1], data[i + 2])
    data[i] = data[i + 1] = data[i + 2] = dark ? 255 - brightness : brightness
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}
