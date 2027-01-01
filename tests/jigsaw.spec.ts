import { expect, test, type Locator, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function press(target: Locator) {
  if (test.info().project.use.hasTouch) await target.tap()
  else await target.click()
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.goto('./#jigsaw')
  await expect(page.getByRole('group', { name: 'Koala puzzle' })).toBeVisible()
})

test('pieces only fit matching spots, with hints, saved progress, a star and replay', async ({ page }) => {
  const piece = button(page, 'Piece 1')
  const spot = button(page, 'Spot 1')
  await press(spot)
  await expect(piece.locator('.hand')).toBeVisible()
  await press(piece)
  await press(button(page, 'Spot 2'))
  await expect(spot.locator('.hand')).toBeVisible()
  await expect(piece).toHaveAttribute('aria-pressed', 'true')
  await press(spot)
  await expect(piece).toBeHidden()
  await expect(button(page, 'Piece 1 in place')).toBeDisabled()

  await press(button(page, '9 pieces'))
  await expect(page.locator('.jigsaw-piece:visible')).toHaveCount(9)
  await press(button(page, 'Piece 9'))
  await press(button(page, 'Spot 9'))
  await press(button(page, 'Next picture'))
  await expect(page.locator('.jigsaw-piece:visible')).toHaveCount(9)
  await page.reload()
  await expect(page.getByRole('group', { name: 'Lion cub puzzle' })).toBeVisible()
  await press(button(page, 'Previous picture'))
  await expect(button(page, 'Piece 9 in place')).toBeDisabled()
  await press(button(page, '4 pieces'))
  await expect(page.locator('.jigsaw-piece:visible')).toHaveCount(3)
  for (const i of [4, 3, 2]) {
    await press(button(page, 'Piece ' + i))
    await press(button(page, 'Spot ' + i))
  }
  await expect(page.getByRole('group', { name: 'Koala completed' })).toBeVisible()
  await press(button(page, 'Next puzzle'))
  await expect(page.getByRole('group', { name: 'Lion cub puzzle' })).toBeVisible()
  await press(button(page, 'Previous picture'))
  await press(button(page, 'Play again'))
  await expect(page.locator('.jigsaw-piece:visible')).toHaveCount(4)
  await press(button(page, 'Choose a picture'))
  await expect(button(page, 'Koala')).toHaveAttribute('aria-description', 'Completed')
  await press(button(page, 'Close'))
  await press(button(page, 'Home'))
  await expect(page.getByRole('navigation')).toBeVisible()
})

test('drag, drop, rotate and complete a puzzle by keyboard', async ({ page, browserName }) => {
  const piece = button(page, 'Piece 3')
  const spot = button(page, 'Spot 3')
  if (test.info().project.use.hasTouch && browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    const rect = (await piece.boundingBox())!
    const box = (await spot.boundingBox())!
    const start = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
    const end = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] })
    await expect(page.locator('.moving-piece')).toBeVisible()
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else await piece.dragTo(spot)
  await expect(button(page, 'Piece 3 in place')).toBeDisabled()
  await expect(page.locator('.moving-piece')).toBeHidden()
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  for (const i of [1, 2, 4]) {
    await button(page, 'Piece ' + i).press('Enter')
    await button(page, 'Spot ' + i).press('Space')
  }
  await expect(button(page, 'Next puzzle')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Play again')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('group', { name: 'Kangaroos puzzle' })).toBeVisible()
})

test('all 36 picture choices work offline, including at 16 pieces', async ({ page, context }) => {
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  await context.setOffline(true)
  await page.reload()
  await press(button(page, '16 pieces'))
  await press(button(page, 'Choose a picture'))
  const tiles = page.locator('.jigsaw-thumbnail img')
  await expect(tiles).toHaveCount(36)
  const files = await tiles.evaluateAll(nodes => Promise.all(nodes.map(async node => {
    const img = node as HTMLImageElement
    await img.decode()
    return img.src
  })))
  expect(new Set(files).size).toBe(36)
  await press(button(page, 'Kangaroos'))
  await expect(page.locator('.jigsaw-piece:visible')).toHaveCount(16)
  await press(button(page, 'Piece 16'))
  await press(button(page, 'Show me where to tap'))
  await expect(button(page, 'Spot 16').locator('.hand')).toBeVisible()
  await press(button(page, 'Spot 16'))
  await expect(button(page, 'Piece 16 in place')).toBeDisabled()
  await press(button(page, 'Next picture'))
  await expect(page.getByRole('group', { name: 'Koala puzzle' })).toBeVisible()
})
