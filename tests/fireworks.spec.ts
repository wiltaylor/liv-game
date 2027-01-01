import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function lit(page: Page) {
  return page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data.some(value => value !== 0)
  })
}

test('every painted rocket fires and the sky repeats the last choice, including with reduced motion', async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.goto('./#fireworks')
  await button(page, 'Mute sound').click()
  const shapes = ['Heart', 'Star', 'Rainbow', 'Flower', 'Planet']
  const status = page.getByRole('status')
  for (const [i, shape] of shapes.entries()) {
    const item = button(page, shape + ' firework')
    if (test.info().project.use.hasTouch) await item.tap()
    else await item.click()
    await expect(item).toHaveAttribute('aria-pressed', 'true')
    await expect(status).toHaveText(shape + ' firework ' + (i + 1))
  }
  const sky = button(page, 'Launch a firework')
  if (test.info().project.use.hasTouch) await sky.tap()
  else await sky.click()
  await expect(status).toHaveText('Planet firework 6')
  await sky.focus()
  await expect(sky).toBeFocused()
  await page.keyboard.press('Space')
  await expect(status).toHaveText('Planet firework 7')
  expect(await lit(page)).toBe(true)
  await expect.poll(() => lit(page)).toBe(false)
  await button(page, 'Show me where to tap').click()
  await expect(button(page, 'Planet firework').locator('.hand')).toBeVisible()
})

test('a sky launch rises, bursts with sound and is cleaned up when going home', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#fireworks')
  // Listen for actual playback. The offline cache can already have both
  // sounds by the time we launch, even on the first visit.
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (this.buffer?.length) performance.mark('sound-start')
    }
  })
  const sounds = () => page.evaluate(() => performance.getEntriesByName('sound-start').length)
  await button(page, 'Launch a firework').click()
  await expect.poll(sounds).toBe(2)
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await expect.poll(() => lit(page)).toBe(true)
  await button(page, 'Mute sound').click()
  await button(page, 'Heart firework').click()
  await expect(page.getByRole('status')).toHaveText('Heart firework 2')
  expect(await sounds()).toBe(2)
  await button(page, 'Home').click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.locator('canvas, .firework-rocket, .hand')).toHaveCount(0)
  await expect(button(page, 'Turn sound on')).toBeVisible()
})
