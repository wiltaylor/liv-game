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

test('Flower Pop grows each flower back and celebrates all six colours once per set', async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.goto('./#flowers')
  await button(page, 'Mute sound').click()
  const names = ['Pink', 'Gold', 'Blue', 'Purple', 'Orange', 'Red']
  const plants = page.locator('.flower-plant')
  const status = page.getByRole('status')
  await expect(plants).toHaveCount(6)

  const pink = button(page, 'Pink flower')
  await pink.press('Space')
  await expect(pink).toBeDisabled()
  await expect(status).toHaveText('Pink flower firework 1')
  await expect(page.locator('.flower-plant[aria-description="Star collected"]')).toHaveCount(1)
  await button(page, 'Show me where to tap').click()
  await expect(button(page, 'Gold flower').locator('.hand')).toBeVisible()
  await expect(pink).toBeEnabled()

  for (const [i, name] of names.entries()) {
    const plant = button(page, name + ' flower')
    if (test.info().project.use.hasTouch) await plant.tap()
    else await plant.click()
    const encore = i === 5 ? '. Rainbow finale!' : ''
    await expect(status).toHaveText(name + ' flower firework ' + (i + 2) + encore)
    await expect(page.locator('.flower-plant[aria-description="Star collected"]')).toHaveCount((i + 1) % 6)
  }
  await expect(page.locator('.flower-plant[aria-disabled="false"]')).toHaveCount(6)
  expect(await lit(page)).toBe(true)
  await expect.poll(() => lit(page), { timeout: 7000 }).toBe(false)
  await pink.click()
  await expect(status).toHaveText('Pink flower firework 8')
  await expect(page.locator('.flower-plant[aria-description="Star collected"]')).toHaveCount(1)
})

test('the tapped flower itself takes flight before the burst and Home stops the show', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#flowers')
  const purple = button(page, 'Purple flower')
  await purple.locator('.flower-head').evaluate((image: HTMLImageElement) => image.decode())
  await page.evaluate(() => {
    const proto = CanvasRenderingContext2D.prototype
    proto.drawImage = new Proxy(proto.drawImage, {
      apply(draw, ctx, args) {
        const source = args[0]
        if (source instanceof HTMLImageElement) performance.mark(source.getAttribute('src')!)
        return Reflect.apply(draw, ctx, args)
      },
    })
  })
  await purple.click()
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName('./art/bloom-purple.webp').length)).toBeGreaterThan(0)
  await expect(purple).toBeEnabled()
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await expect.poll(() => lit(page)).toBe(true)
  await page.locator('.flower-plant').evaluateAll(buttons => buttons.forEach(item => (item as HTMLButtonElement).click()))
  await expect(page.getByRole('status')).toContainText('Rainbow finale!')
  await button(page, 'Home').click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.locator('canvas, .flower-plant, .hand')).toHaveCount(0)
})
