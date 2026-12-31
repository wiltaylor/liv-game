import { readFile } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const sheet = (page: Page) => page.locator('.colour-paper > svg')

async function press(target: Locator) {
  if (test.info().project.use.hasTouch) await target.tap()
  else await target.click()
}

// Find actual exposed ink or paper, since a shape can have another area on top.
function targetPoint(element: Element) {
  const box = element.getBoundingClientRect()
  for (const v of [.5, .25, .75, .1, .9]) {
    for (const u of [.5, .25, .75, .1, .9]) {
      const x = box.x + box.width * u
      const y = box.y + box.height * v
      if (document.elementFromPoint(x, y) === element) return { x, y }
    }
  }
}

async function fill(page: Page, region: Locator) {
  const point = await region.evaluate(targetPoint)
  if (!point) throw new Error('No tappable point on ' + await region.getAttribute('aria-label'))
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(point.x, point.y)
  else await page.mouse.click(point.x, point.y)
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.goto('./#colouring')
  await expect(sheet(page)).toHaveAccessibleName('Butterfly')
})

test('colours stay inside a region and can be replaced, erased, undone or reset', async ({ page }) => {
  const heart = button(page, 'Left upper heart')
  const wing = button(page, 'Left upper wing')
  const undo = button(page, 'Undo')
  const redo = button(page, 'Redo')
  await expect(page.locator('.crayon')).toHaveCount(12)
  await expect(undo).toBeDisabled()
  await expect(button(page, 'pink')).toHaveAttribute('aria-pressed', 'true')
  await fill(page, heart)
  await expect(heart).toHaveAttribute('fill', '#f565a9')
  await expect(wing).toHaveAttribute('fill', '#ffffff')
  await press(button(page, 'blue'))
  await fill(page, wing)
  await expect(wing).toHaveAttribute('fill', '#3b9cf1')
  await expect(heart).toHaveAttribute('fill', '#f565a9')
  await press(button(page, 'yellow'))
  await fill(page, heart)
  await fill(page, heart)
  await press(undo)
  await expect(heart).toHaveAttribute('fill', '#f565a9')
  await press(redo)
  await expect(heart).toHaveAttribute('fill', '#ffcf2c')
  await press(button(page, 'Eraser'))
  await fill(page, wing)
  await expect(wing).toHaveAttribute('fill', '#ffffff')
  await expect(heart).toHaveAttribute('fill', '#ffcf2c')
  await press(undo)
  await press(button(page, 'Clear picture'))
  await expect(sheet(page).locator('[data-area]:not([fill="#ffffff"])')).toHaveCount(0)
  await press(undo)
  await expect(heart).toHaveAttribute('fill', '#ffcf2c')
  await expect(wing).toHaveAttribute('fill', '#3b9cf1')
  await press(button(page, 'Next picture'))
  await expect(button(page, 'Eraser')).toHaveAttribute('aria-pressed', 'false')
  await expect(button(page, 'yellow')).toHaveAttribute('aria-pressed', 'true')
  await expect(undo).toBeDisabled()
  await press(button(page, 'Previous picture'))
  await press(redo)
  await expect(button(page, 'Clear picture')).toBeDisabled()
})

test('all 36 pictures have reachable independent areas and remember their colours offline', async ({ page, context }) => {
  test.setTimeout(60000)
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  await context.setOffline(true)
  await page.reload()
  const gallery = button(page, 'Choose a picture')
  const thumbs = page.locator('.colour-thumbnail')
  await press(gallery)
  await expect(thumbs).toHaveCount(36)
  const names = await thumbs.evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-label')!))
  expect(new Set(names).size).toBe(36)
  expect(names).toContain('Cheeky Parrot')
  await press(button(page, 'Close'))
  await press(button(page, 'green'))
  const art = sheet(page)
  for (const name of names) {
    await expect(art).toHaveAccessibleName(name)
    const parts = art.locator('[data-area]')
    const labels = await parts.evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-label')))
    expect(labels.length, name).toBeGreaterThanOrEqual(4)
    expect(new Set(labels).size, name).toBe(labels.length)
    // Test visible paths, not the bounding boxes that overlap nested regions.
    for (const part of await parts.all()) {
      expect(await part.evaluate(targetPoint), name + ' / ' + await part.getAttribute('aria-label')).toBeDefined()
    }
    await fill(page, parts.first())
    await expect(parts.first()).toHaveAttribute('fill', '#40bf80')
    await press(button(page, 'Next picture'))
  }
  await expect(art).toHaveAccessibleName(names[0])
  await press(button(page, 'Previous picture'))
  await expect(art).toHaveAccessibleName(names.at(-1)!)
  await page.reload()
  await expect(art).toHaveAccessibleName(names.at(-1)!)
  await press(gallery)
  await expect(thumbs.locator('[fill="#40bf80"]')).toHaveCount(36)
  await press(button(page, 'Cheeky Parrot'))
  await expect(art).toHaveAccessibleName('Cheeky Parrot')
  await expect(art.locator('[fill="#40bf80"]')).toHaveCount(1)
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await expect(art.locator('[fill="#40bf80"]')).toHaveCount(1)
  await press(button(page, 'Home'))
  await press(button(page, 'Colouring In'))
  await expect(art).toHaveAccessibleName('Cheeky Parrot')
  await expect(art.locator('[fill="#40bf80"]')).toHaveCount(1)
})

test('keyboard play, finishing a picture, and downloading the actual coloured page', async ({ page }) => {
  const art = sheet(page)
  const gallery = button(page, 'Choose a picture')
  await press(button(page, 'blue'))
  const face = button(page, 'Face')
  await face.focus()
  await page.keyboard.press('Space')
  await expect(face).toHaveAttribute('fill', '#3b9cf1')
  for (const target of await art.locator('[data-area]').all()) {
    await target.press('Enter')
  }
  await expect(gallery).toHaveClass(/coloured/)
  await press(gallery)
  const download = page.waitForEvent('download')
  await press(button(page, 'Download this picture'))
  const file = await download
  expect(file.suggestedFilename()).toBe('play-garden-butterfly.png')
  const data = await readFile(await file.path())
  const pixels = await page.evaluate(async base64 => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + base64
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 320
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, 320, 320)
    return [[0, 0], [160, 100]].map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data])
  }, data.toString('base64'))
  expect(pixels).toEqual([[255, 255, 255, 255], [59, 156, 241, 255]])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.keyboard.press('ArrowRight')
  await expect(art).toHaveAccessibleName('Cheeky Parrot')
  await page.keyboard.press('ArrowLeft')
  await expect(gallery).toHaveClass(/coloured/)
  await press(button(page, 'red'))
  await fill(page, face)
  await expect(face).toHaveAttribute('fill', '#fa5355')
})

test('koala points to a blank part, and storage failures keep the picture playable', async ({ page }) => {
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await press(button(page, 'Show me where to tap'))
  await page.clock.fastForward(400)
  const hint = page.locator('.colour-hint .hand')
  await expect(hint).toBeVisible()
  const part = await hint.evaluate(hand => {
    const box = hand.parentElement!.getBoundingClientRect()
    return document.elementFromPoint(box.left, box.top)?.getAttribute('aria-description')
  })
  expect(part).toBe('Uncoloured')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError') }
  })
  await fill(page, button(page, 'Face'))
  await expect(page.getByRole('status')).toBeVisible()
  await expect(hint).toBeHidden()
  await press(button(page, 'Home'))
  await press(button(page, 'Colouring In'))
  await expect(button(page, 'Face')).toHaveAttribute('aria-description', 'pink')
  await press(button(page, 'blue'))
  await fill(page, button(page, 'Face'))
  await expect(button(page, 'Face')).toHaveAttribute('aria-description', 'blue')
})
