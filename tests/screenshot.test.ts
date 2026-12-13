import { expect, it } from 'vitest'
import { recognizedPrice } from '../src/screenshot'

it.each([
  ['141Р.', '141'], ['533 ₽', '533'], ['2 199,50 руб.', '2199,50'],
  ['141 ₽ 216 ₽', undefined], ['1 4', undefined], ['141 USD', undefined], ['', undefined],
])('цена из области %s', (text, expected) => {
  expect(recognizedPrice(text)).toBe(expected)
})
