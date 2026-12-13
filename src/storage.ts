import { statuses, webLink, type Gift, type Person } from './model'

export const storageKey = 'gift-manager.people.v1'
const isMoney = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
function isGift(value: unknown): value is Gift {
  return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    (value.photoId === undefined || typeof value.photoId === 'string') &&
    isMoney(value.price) && typeof value.selected === 'boolean' &&
    statuses.some(status => status === value.status) && Array.isArray(value.urls) &&
    value.urls.every(url => typeof url === 'string' && webLink(url))
}
function isPerson(value: unknown): value is Person {
  return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    isMoney(value.budget) && Array.isArray(value.gifts) && value.gifts.every(isGift)
}
export function readPeople(storage: Pick<Storage, 'getItem'>): Person[] {
  const raw = storage.getItem(storageKey)
  if (raw === null) return []
  const data: unknown = JSON.parse(raw)
  if (!Array.isArray(data) || !data.every(isPerson)) throw new Error('Некорректный формат списка')
  return data
}
export function writePeople(storage: Pick<Storage, 'setItem'>, people: Person[]) {
  storage.setItem(storageKey, JSON.stringify(people))
}
