import { expect, it, vi } from 'vitest'
import { readPeople, writePeople } from '../src/storage'

it('восстанавливает людей с их бюджетами', () => {
  let saved: string | null = null
  const store = { getItem: () => saved, setItem: (_: string, value: string) => { saved = value } }
  expect(readPeople(store)).toEqual([])
  const people = ['Аня', 'Миша'].map((name, i) => ({ id: String(i), name, budget: i * 100, gifts: [] }))
  writePeople(store, people)
  expect(readPeople(store)).toEqual(people)
})
it('сообщает об ошибке записи', () => {
  const setItem = vi.fn(() => { throw new Error('quota') })
  expect(() => writePeople({ setItem }, [])).toThrow('quota')
})
