import { expect, test, type Page } from '@playwright/test'

async function rectangle(page: Page, left: number, top: number, right: number, bottom: number) {
  const shot = page.getByAltText('Скриншот для выделения')
  await shot.scrollIntoViewIfNeeded()
  const box = (await shot.boundingBox())!
  await page.mouse.move(box.x + left * box.width, box.y + top * box.height)
  await page.mouse.down()
  await page.mouse.move(box.x + right * box.width, box.y + bottom * box.height, { steps: 4 })
  await page.mouse.up()
}

async function sample(page: Page, text: string) {
  const data = await page.evaluate(value => {
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 200
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111'
    ctx.font = '54px Arial'
    ctx.fillText(value, 30, 95)
    return canvas.toDataURL('image/png').split(',')[1]
  }, text)
  return { name: text + '.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}

test('две области OCR, фото, отмена и повторное открытие подарка', async ({ page }) => {
  test.setTimeout(90000)
  const ocrAssets: string[] = []
  page.on('request', request => { if (request.url().includes('/ocr/')) ocrAssets.push(request.url()) })
  await page.goto('./')
  await page.getByRole('button', { name: 'Добавить человека', exact: true }).first().click()
  await page.getByLabel('Имя', { exact: true }).fill('Саша')
  await page.getByLabel('Бюджет, ₽').fill('500')
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await page.getByRole('button', { name: 'Добавить идею' }).click()
  await page.getByLabel('Название', { exact: true }).fill('Черновик')
  await page.getByRole('button', { name: 'Из скриншотов' }).click()
  await page.getByRole('button', { name: 'Отмена' }).click()
  await expect(page.getByLabel('Название', { exact: true })).toHaveValue('Черновик')
  expect(ocrAssets).toEqual([])

  await page.getByRole('button', { name: 'Из скриншотов' }).click()
  await page.getByLabel('Скриншоты одного товара').setInputFiles([
    await sample(page, 'Книга'), await sample(page, '533'),
  ])
  await rectangle(page, .01, .12, .55, .57)
  await page.getByRole('button', { name: 'Название', exact: true }).click()
  await expect(page.getByLabel('Название из снимка')).toHaveValue('Книга', { timeout: 35000 })
  await page.getByRole('combobox', { name: 'Снимок', exact: true }).selectOption('1')
  await rectangle(page, .01, .12, .55, .57)
  await page.getByRole('button', { name: 'Цена', exact: true }).click()
  await expect(page.getByLabel('Цена из снимка, ₽')).toHaveValue('533', { timeout: 15000 })
  await page.getByRole('button', { name: 'Фото', exact: true }).click()
  await expect(page.getByAltText('Вырезанное фото')).toBeVisible()
  await page.getByRole('button', { name: 'Увеличить — Вырезанное фото' }).click()
  await expect(page.getByRole('dialog', { name: 'Вырезанное фото' }).getByRole('img')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Цена из снимка, ₽')).toHaveValue('533')
  await page.getByRole('button', { name: 'Применить' }).click()
  await expect(page.getByLabel('Название', { exact: true })).toHaveValue('Книга')
  await expect(page.getByLabel('Цена, ₽', { exact: true })).toHaveValue('533')
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await page.getByRole('checkbox', { name: 'В чек: Книга' }).check()
  await expect(page.getByTestId('receipt-total')).toContainText('533')
  const photo = page.getByAltText('Фото: Книга', { exact: true })
  await expect(photo).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Открыть Саша' }).click()
  await expect(photo).toBeVisible()
  await photo.click()
  const viewer = page.getByRole('dialog', { name: 'Фото: Книга' })
  await expect(viewer.getByRole('img')).toBeVisible()
  await expect(viewer.getByRole('img')).toHaveCSS('object-fit', 'contain')
  await viewer.getByRole('button', { name: 'Закрыть фото' }).click()
  await expect(viewer).toBeHidden()
  await page.getByRole('button', { name: 'Изменить идею Книга' }).click()
  await page.getByRole('button', { name: 'Из скриншотов' }).click()
  await page.getByLabel('Скриншоты одного товара').setInputFiles(await sample(page, 'Другое фото'))
  await rectangle(page, .01, .1, .9, .7)
  await page.getByRole('button', { name: 'Фото', exact: true }).click()
  await page.getByRole('button', { name: 'Применить' }).click()
  const oldPhotoId = await page.evaluate(() => JSON.parse(localStorage.getItem('gift-manager.people.v1')!)[0].gifts[0].photoId)
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('gift-manager.people.v1')!)[0].gifts[0].photoId)).not.toBe(oldPhotoId)
  await expect(photo).toBeVisible()
  await expect.poll(() => photo.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(480)
  await page.getByRole('button', { name: 'Изменить идею Книга' }).click()
  await page.getByRole('button', { name: 'Убрать фото' }).click()
  await page.getByRole('button', { name: 'Закрыть' }).click()
  await expect(photo).toBeVisible()
  await page.getByRole('button', { name: 'Изменить идею Книга' }).click()
  await page.getByRole('button', { name: 'Убрать фото' }).click()
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(photo).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => new Promise<number>((resolve, reject) => {
    const req = indexedDB.open('gift-manager.photos')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const count = req.result.transaction('thumbnails').objectStore('thumbnails').count()
      count.onsuccess = () => { resolve(count.result); req.result.close() }
    }
  }))).toBe(0)
})
