import { describe, expect, it } from 'vitest'
import { parseMoney, receiptTotal, webLink } from '../src/model'

it('принимает только полные адреса сайтов', () => {
  expect(webLink('https://example.com/present')).toBe(true)
  for (const url of ['https:example.com', 'https:/example.com', 'https:///example.com', '/present', 'https://']) {
    expect(webLink(url)).toBe(false)
  }
})

describe('цены в копейках', () => {
  it.each([['0', 0], ['1,05', 105], ['1.5', 150], [' 5 000 ', 500000], ['-1', null], ['1.234', null], ['', null], ['1e4', null]])('%s → %s', (input, result) => {
    expect(parseMoney(String(input))).toBe(result)
  })
  it('суммирует только выбранные подарки', () => {
    const gifts = [{ price: 180000, selected: true }, { price: 350000, selected: true }]
    expect(receiptTotal(gifts)).toBe(530000)
    gifts[1].selected = false
    expect(receiptTotal(gifts)).toBe(180000)
    expect(receiptTotal([])).toBe(0)
  })
})
