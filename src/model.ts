export const statuses = ['На рассмотрении', 'Заказано', 'Куплено'] as const
export type Status = typeof statuses[number]

export interface Gift {
  id: string
  name: string
  price: number
  urls: string[]
  status: Status
  selected: boolean
  photoId?: string
}

export type GiftFields = Pick<Gift, 'name' | 'price' | 'urls' | 'status'>

// getRandomValues also works when a phone opens the local preview over Wi-Fi.
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

export interface Person {
  id: string
  name: string
  budget: number
  gifts: Gift[]
}

export function parseMoney(text: string): number | null {
  const match = /^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,](\d{1,2}))?$/.exec(text.trim())
  if (!match) return null
  const cents = Number(match[1].replace(/\s/g, '') + (match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? cents : null
}

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const money = (cents: number) => rubles.format(cents / 100)
export const inputMoney = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, '').replace('.', ',')
export function receiptTotal(gifts: ReadonlyArray<Pick<Gift, 'price' | 'selected'>>): number {
  return gifts.reduce((sum, gift) => sum + (gift.selected ? gift.price : 0), 0)
}
export function webLink(value: string): boolean {
if (!/^https?:\/\/[^/\\\s?#]/i.test(value)) return false
  try { return Boolean(new URL(value).hostname) }
  catch { return false }
}
