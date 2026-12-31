import { expect, test, type Locator } from '@playwright/test'

async function find(bird: Locator) {
  if (test.info().project.use.hasTouch) await bird.tap()
  else await bird.click()
}

test('Cheeky Parrot visits every scene offline and chooses a new perch on return', async ({ page, context }) => {
  await page.goto('./#parrot')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  await context.setOffline(true)
  await page.reload()
  const stage = page.locator('.stage')
  const bird = page.getByRole('button', { name: 'Find the parrot' })
  const first = await bird.boundingBox()
  for (const place of ['rainforest', 'beach', 'train', 'orchard', 'snow', 'forest']) {
    await expect(stage).toHaveAttribute('data-place', place)
    await expect(bird).toBeInViewport({ ratio: .99 })
    await expect(bird).toBeEnabled()
    await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode())))
    await expect(bird.locator('.parrot-body > img:visible')).toHaveCount(1)
    await find(bird)
    await expect(bird.locator('.laughing')).toBeVisible()
    // A second tap while laughing must not skip the next painting.
    await bird.dispatchEvent('click')
  }
  await expect(stage).toHaveAttribute('data-place', 'rainforest')
  expect(await bird.boundingBox()).not.toEqual(first)
  await bird.press('Enter')
  await expect(stage).toHaveAttribute('data-place', 'beach')
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
})

test('the koala and three misses show the parrot without moving it or playing speech', async ({ page }) => {
  const sounds: string[] = []
  page.on('request', request => {
    if (request.url().endsWith('.mp3')) sounds.push(request.url())
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Cheeky Parrot' }).click()
  const bird = page.getByRole('button', { name: 'Find the parrot' })
  const start = await bird.boundingBox()
  await page.getByRole('button', { name: 'Show me where to tap' }).click()
  await expect(bird.locator('.hand')).toBeVisible()
  const { width, height } = page.viewportSize()!
  for (let i = 0; i < 3; i++) await page.mouse.click(width / 2, height / 2)
  await expect(bird.locator('.hand')).toBeVisible({ timeout: 2000 })
  expect(await bird.boundingBox()).toEqual(start)
  expect(sounds).toEqual([])
  const chirp = page.waitForResponse(response => response.url().endsWith('/audio/chirp.mp3'))
  await find(bird)
  expect((await chirp).ok()).toBe(true)
  await expect(page.locator('.stage')).toHaveAttribute('data-place', 'beach')
  await expect(bird.locator('.hand')).toBeHidden()
})

test('the wings flap in flight, rotation keeps the target on screen and Home cancels play', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#parrot')
  const bird = page.getByRole('button', { name: 'Find the parrot' })
  await find(bird)
  await expect(bird.locator('.wingbeat')).toBeVisible()
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await expect(page.locator('.stage')).toHaveAttribute('data-place', 'beach')
  await expect(bird).toBeInViewport({ ratio: .99 })
  await find(bird)
  await expect(bird.locator('.wingbeat')).toBeVisible()
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.locator('.scenery, .parrot, .spark')).toHaveCount(0)
})

test.describe('before the offline download finishes', () => {
  test.use({ serviceWorkers: 'block' })

  test('an interrupted download gives a new hiding spot and retries the missing picture', async ({ page }) => {
    await page.route('**/art/parrot-beach.webp', route => route.abort(), { times: 1 })
    await page.goto('./#parrot')
    const bird = page.getByRole('button', { name: 'Find the parrot' })
    const start = await bird.boundingBox()
    await find(bird)
    await expect(bird).toBeEnabled()
    await expect(page.locator('.stage')).toHaveAttribute('data-place', 'rainforest')
    expect(await bird.boundingBox()).not.toEqual(start)
    await find(bird)
    await expect(page.locator('.stage')).toHaveAttribute('data-place', 'beach')
    await page.locator('.scenery').first().evaluate((img: HTMLImageElement) => img.decode())
  })
})
