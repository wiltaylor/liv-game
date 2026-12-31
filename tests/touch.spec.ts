import { expect, test } from '@playwright/test'

test.use({ hasTouch: true })

test('one finger contact plays once, including slides and a second resting finger', async ({ page, browserName }) => {
  await page.goto('./')
  const card = page.getByRole('button', { name: 'My Garden' })
  const pot = page.locator('.plant').first()
  const cdp = browserName === 'chromium' ? await page.context().newCDPSession(page) : undefined
  if (cdp) {
    const { x, y, width, height } = (await card.boundingBox())!
    const finger = { x: x + width / 2, y: y + height / 2, id: 1 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] })
    // The game is already open before the finger slides off or lifts.
    await expect(pot).toHaveAccessibleName('Plant a seed 1')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, y: finger.y + 25 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(pot).toHaveAccessibleName('Plant a seed 1')

    const box = (await pot.boundingBox())!
    const thumb = { x: 4, y: 100, id: 2 }
    const other = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 3 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb, other] })
    await expect(pot).toHaveAccessibleName('Water the seed 1')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await card.tap()
    await pot.tap()
  }
  await expect(pot).toHaveAccessibleName('Water the seed 1')
  await pot.tap()
  await expect(pot).toHaveAccessibleName('Water the sprout 1')
  const home = page.getByRole('button', { name: 'Home' })
  if (cdp) {
    const { x, y, width, height } = (await home.boundingBox())!
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
    })
    // A resting finger on the navigation controls must not interrupt play.
    await expect(pot).toBeVisible()
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await home.tap()
  }
  await expect(card).toBeVisible()
})

test('a near miss on a play picture is accepted, but a distant tap is ignored', async ({ page }) => {
  await page.goto('./')
  const card = page.getByRole('button', { name: 'Bubble Pop' })
  const { x, y, height } = (await card.boundingBox())!
  await page.touchscreen.tap(2, 2)
  await expect(card).toBeVisible()
  await page.touchscreen.tap(x - 6, y + height / 2)
  await expect(page.getByRole('heading')).toHaveText('Bubble Pop')
  const bubble = page.getByRole('button', { name: 'Pop bubble' }).first()
  const box = (await bubble.boundingBox())!
  await page.touchscreen.tap(box.x + box.width / 2, box.y - 6)
  await expect(bubble).toHaveClass(/popped/)
})

test('the final watering and a quick second contact cannot restart the garden by accident', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.setItem('olivia-play-garden:plants', '4,3,4,tulip,daisy,violet'))
  await page.getByRole('button', { name: 'My Garden' }).tap()
  const again = page.getByRole('button', { name: 'Again' })
  await expect(again).toBeHidden()
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await page.getByRole('button', { name: 'Water the bud 2' }).tap()
  await expect(again).toBeVisible()
  await expect(again).toBeDisabled()
  const rect = (await again.boundingBox())!
  await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await expect(page.locator('.visitor')).toHaveCount(3)
  await page.clock.fastForward(550)
  await expect(again).toBeEnabled()
  await again.tap()
  await expect(again).toBeHidden()
  await expect(page.getByRole('button', { name: /^Plant a seed/ })).toHaveCount(3)
})

test('colouring allows a resting thumb and a near miss without painting across a slide', async ({ page, browserName }) => {
  await page.goto('./#colouring')
  const paper = page.locator('.colour-paper > svg')
  const wing = page.getByRole('button', { name: 'Left upper wing' })
  const { x, y, width } = (await paper.boundingBox())!
  const line = y + width * .36
  const edge = await wing.evaluate((wing, { x, line }) => {
    for (let left = x; left < x + 100; left++) {
      if (document.elementFromPoint(left, line) === wing) return left
    }
    throw new Error('Wing missing')
  }, { x, line })
  await page.touchscreen.tap(x + 6, y + 6)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
  const finger = { x: edge - 6, y: line, id: 2 }
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    const thumb = { x: 3, y: 130, id: 1 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb, finger] })
    await expect(wing).toHaveAttribute('aria-description', 'pink')
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [thumb, { ...finger, x: x + width / 2 }],
    })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.touchscreen.tap(finger.x, finger.y)
  }
  await expect(wing).toHaveAttribute('aria-description', 'pink')
  await expect(paper.locator('[aria-description="pink"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo' }).tap()
  await expect(paper.locator('[aria-description="pink"]')).toHaveCount(0)
  // A tap on the little black eye still colours the face around it.
  await page.touchscreen.tap(x + width * 137 / 320, y + width * 122 / 320)
  await expect(page.getByRole('button', { name: 'Face', exact: true })).toHaveAttribute('aria-description', 'pink')
})
