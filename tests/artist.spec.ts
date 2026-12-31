import { readFile } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'

function tool(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

async function press(node: Locator) {
  if (test.info().project.use.hasTouch) await node.tap()
  else await node.click()
}

async function centre(page: Page) {
  return page.locator('.paper canvas').evaluate((canvas: HTMLCanvasElement) => {
    const pixel = canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1)
    return [...pixel.data]
  })
}

test('an old painting becomes page one, with a protected favourite and an editable copy', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.setItem('olivia-play-garden:painting-v1',
    JSON.stringify([{ tool: 'green', ratio: 1, points: [[.5, .5]] }])))
  await press(tool(page, 'Little Artist'))
  const green = [64, 191, 128, 255]
  await expect.poll(() => centre(page)).toEqual(green)
  await press(tool(page, 'Star picture'))
  await expect(tool(page, 'Unstar picture')).toHaveAttribute('aria-pressed', 'true')
  await expect(tool(page, 'Clear picture')).toBeDisabled()
  await press(tool(page, 'blue'))
  await press(page.locator('.paper canvas'))
  await expect(page.locator('.show-pages')).toHaveText('2 / 2')
  expect(await centre(page)).toEqual([59, 156, 241, 255])
  await press(tool(page, 'Previous page'))
  expect(await centre(page)).toEqual(green)
  await expect(tool(page, 'Unstar picture')).toBeVisible()
  await press(tool(page, 'Next page'))
  await press(tool(page, 'Clear picture'))
  await press(tool(page, 'Previous page'))
  await press(tool(page, 'Next page'))
  await press(tool(page, 'Undo'))
  expect(await centre(page)).toEqual([59, 156, 241, 255])
  await page.reload()
  await expect(page.locator('.show-pages')).toHaveText('2 / 2')
  await press(page.locator('.show-pages'))
  await press(tool(page, 'Page 1, starred'))
  expect(await centre(page)).toEqual(green)
  await press(tool(page, 'Unstar picture'))
  await expect(tool(page, 'Star picture')).toHaveAttribute('aria-pressed', 'false')
})

test('a parent can keep a starred page as a PNG outside the app', async ({ page }) => {
  await page.goto('./#artist')
  await press(tool(page, 'blue'))
  await press(page.locator('.paper canvas'))
  await press(tool(page, 'Star picture'))
  await press(page.locator('.show-pages'))
  const downloaded = page.waitForEvent('download')
  await press(tool(page, 'Download starred picture'))
  const file = await downloaded
  expect(file.suggestedFilename()).toBe('play-garden-1.png')
  const png = await readFile(await file.path())
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  const colours = await page.evaluate(async bytes => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + bytes
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const context = canvas.getContext('2d')!
    context.drawImage(img, 0, 0)
    return [[0, 0], [img.width / 2, img.height / 2]].map(([x,y]) => [...context.getImageData(x,y,1,1).data])
  }, png.toString('base64'))
  expect(colours).toEqual([[255, 254, 250, 255], [59, 156, 241, 255]])
})

test('twenty recent pictures plus favourites survive closing, reloading and an extra blank page', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('./#artist')
  const paper = page.locator('.paper canvas')
  const next = tool(page, 'New page')
  const counter = page.locator('.show-pages')
  await press(tool(page, 'green'))
  await press(paper)
  await press(tool(page, 'Star picture'))
  for (let i = 0; i < 21; i++) {
    await press(next)
    await expect(next).toBeDisabled()
    if (i === 0) await press(tool(page, 'red'))
    if (i === 1) await press(tool(page, 'blue'))
    await press(paper)
  }
  await expect(counter).toHaveText('21 / 21')
  await press(next)
  await expect(counter).toHaveText('22 / 22')
  await press(tool(page, 'Home'))
  await press(tool(page, 'Little Artist'))
  await page.reload()
  await expect(counter).toHaveText('22 / 22')
  expect((await centre(page))[3]).toBe(0)
  await press(counter)
  await expect(page.locator('.page-preview')).toHaveCount(22)
  await press(tool(page, 'Page 1, starred'))
  expect(await centre(page)).toEqual([64, 191, 128, 255])
  await press(tool(page, 'Next page'))
  expect(await centre(page)).toEqual([59, 156, 241, 255])
  await press(tool(page, 'Previous page'))
  await press(tool(page, 'Unstar picture'))
  await expect(counter).toHaveText('1 / 21')
  await page.reload()
  await expect(counter).toHaveText('1 / 20')
  expect(await centre(page)).toEqual([64, 191, 128, 255])
})

test('the eraser removes part of a picture, undo restores it, and erased marks stay erased', async ({ page }) => {
  await page.goto('./#artist')
  const paper = page.locator('.paper canvas')
  await press(tool(page, 'Cheeky Parrot stamp'))
  await press(paper)
  await expect.poll(async () => (await centre(page))[3]).toBe(255)
  await press(tool(page, 'Eraser'))
  await press(paper)
  expect((await centre(page))[3]).toBe(0)
  await press(tool(page, 'Undo'))
  expect((await centre(page))[3]).toBe(255)
  await press(tool(page, 'Redo'))
  await press(tool(page, 'New page'))
  await press(tool(page, 'red'))
  await press(paper)
  await press(tool(page, 'Eraser'))
  await press(paper)
  await press(tool(page, 'Previous page'))
  await page.reload()
  await expect(page.locator('.show-pages')).toHaveText('1 / 2')
  await expect.poll(() => paper.evaluate((node: HTMLCanvasElement) => {
    const ctx = node.getContext('2d')!
    return ctx.getImageData(0, 0, node.width, node.height).data.some(value => value !== 0)
  })).toBe(true)
  expect((await centre(page))[3]).toBe(0)
  await press(tool(page, 'Next page'))
  expect((await centre(page))[3]).toBe(0)
})

test('More offers all stamps offline and the five distinct most recent choices persist', async ({ page, context }) => {
  await page.goto('./#artist')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  await context.setOffline(true)
  await page.reload()
  const more = tool(page, 'More stamps')
  const bar = page.locator('.stickers .stamp')
  await expect(bar).toHaveCount(5)
  await expect(bar.first()).toHaveAccessibleName('Cheeky Parrot stamp')
  await press(more)
  const picker = page.getByRole('dialog')
  await expect(picker.locator('.stamp-option')).toHaveCount(72)
  await picker.locator('img').evaluateAll(nodes => Promise.all(nodes.map(img => (img as HTMLImageElement).decode())))
  await page.keyboard.press('Escape')
  await expect(picker).toBeHidden()
  await expect(page.getByRole('heading')).toHaveText('Little Artist')
  for (const name of ['sun', 'rainbow', 'dinosaur', 'penguin', 'fire station', 'moon', 'rainbow']) {
    await press(more)
    await press(picker.getByRole('button', { name: name + ' stamp', exact: true }))
    await expect(bar.first()).toHaveAttribute('aria-pressed', 'true')
  }
  await page.reload()
  await expect(bar).toHaveCount(5)
  expect(await bar.evaluateAll(nodes => nodes.map(item => item.getAttribute('aria-label'))))
    .toEqual(['rainbow stamp', 'moon stamp', 'fire station stamp', 'penguin stamp', 'dinosaur stamp'])
  await press(more)
  await press(picker.getByRole('button', { name: 'Cheeky Parrot stamp' }))
  await expect(bar.first()).toHaveAccessibleName('Cheeky Parrot stamp')
})

test('a mark erased in landscape stays erased after rotating back and reopening the book', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#artist')
  const paper = page.locator('.paper canvas')
  await paper.click({ position: { x: 230, y: 110 } })
  await page.setViewportSize({ width: 844, height: 390 })
  await expect.poll(() => paper.evaluate((c: HTMLCanvasElement) => c.width > c.height)).toBe(true)
  const dot = await paper.evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
    let x = 0
    let y = 0
    let count = 0
    for (let i = 0; i < data.length / 4; i++) {
      if (!data[4 * i + 3]) continue
      x += i % c.width
      y += Math.floor(i / c.width)
      count++
    }
    return { x: x / count * c.clientWidth / c.width, y: y / count * c.clientHeight / c.height }
  })
  await press(tool(page, 'Eraser'))
  await paper.click({ position: dot })
  const blank = () => paper.evaluate((c: HTMLCanvasElement) =>
    !c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some(value => value !== 0))
  expect(await blank()).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => paper.evaluate((c: HTMLCanvasElement) => c.height > c.width)).toBe(true)
  expect(await blank()).toBe(true)
  await page.reload()
  await expect(tool(page, 'Undo')).toBeEnabled()
  expect(await blank()).toBe(true)
  await press(tool(page, 'Undo'))
  expect(await blank()).toBe(false)
})
