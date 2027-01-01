import { expect, test, type Page, type Locator } from '@playwright/test'

const games = ['Bubble Pop', 'Feed Bunny', 'Little Artist', 'Animal Farm', 'My Garden', 'Shape Match', 'Cheeky Parrot', 'Tiny Town', 'X & O', 'Colouring In', 'Jigsaw', 'Fireworks', 'Memory', 'Flower Pop']
const byName = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap()
  else await button.click()
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.goto('./')
  await expect(page.getByRole('heading')).toHaveAccessibleName('Olivia’s Play Garden')
})

test('every illustration opens a game with Home, a visual hint and a way back', async ({ page }) => {
  for (const name of games) {
    const card = byName(page, name)
    await expect(card).toBeInViewport({ ratio: .98 })
    await press(card)
    await expect(page.getByRole('heading')).toHaveText(name)
    await expect(byName(page, 'Show me where to tap')).toBeVisible()
    await expect(byName(page, 'Mute sound')).toBeVisible()
    await press(byName(page, 'Home'))
    await expect(card).toBeVisible()
  }
  await press(byName(page, 'Animal Farm'))
  await page.goBack()
  await expect(byName(page, 'Animal Farm')).toBeVisible()
})

test('mute persists and turning effects on plays a soft bloop', async ({ page }) => {
  await press(byName(page, 'Mute sound'))
  await page.reload()
  await expect(byName(page, 'Turn sound on')).toBeVisible()
  await press(byName(page, 'Feed Bunny'))
  const effect = page.waitForResponse(response => response.url().endsWith('/audio/bloop.mp3'))
  await press(byName(page, 'Turn sound on'))
  expect((await effect).ok()).toBe(true)
  await expect(byName(page, 'Mute sound')).toBeVisible()
})

test('bubbles pop, reveal a surprise and come back', async ({ page }) => {
  await press(byName(page, 'Bubble Pop'))
  const bubbles = byName(page, 'Pop bubble')
  await expect(bubbles).toHaveCount(12)
  await press(bubbles.nth(0))
  await expect(bubbles.nth(0)).toHaveClass(/popped/)
  for (let i = 1; i < 4; i++) await press(bubbles.nth(i))
  await expect(page.locator('.surprise')).toBeVisible()
  await expect(page.locator('.soap.popped')).toHaveCount(0)
  await press(bubbles.first())
  await expect(bubbles.first()).toHaveClass(/popped/)
})

for (const [game, first] of [['Feed Bunny', 'carrot'], ['Shape Match', 'star']]) {
  test(game + ' gives a hint and then advances on a match', async ({ page }) => {
    await press(byName(page, game))
    const target = page.locator('.target')
    const answers = page.locator('.answer')
    await expect(target).toHaveAccessibleName(new RegExp(first))
    await expect(answers).toHaveCount(3)
    expect(new Set(await answers.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')))).size).toBe(3)
    await press(page.locator('.answer:not([aria-label="' + first + '"])').first())
    await expect(byName(page, first).locator('.hand')).toBeVisible()
    await press(byName(page, first))
    await expect(target).toHaveClass(/happy/)
    await expect(target).not.toHaveAccessibleName(new RegExp(first))
    const label = await target.getAttribute('aria-label')
    const requested = label!.split('.')[0].split(' ').at(-1)!
    await press(byName(page, requested))
    await expect(target).toHaveClass(/happy/)
    await press(byName(page, 'Home'))
    await expect(page.locator('.hand, .flying, .spark')).toHaveCount(0)
  })
}

test('each farm animal has its own call and recorded sound', async ({ page }) => {
  await press(byName(page, 'Animal Farm'))
  const animals = { cow: 'Moo!', pig: 'Oink!', sheep: 'Baa!', horse: 'Neigh!', duck: 'Quack!', hen: 'Cluck!' }
  for (const [name, call] of Object.entries(animals)) {
    const fetched = page.waitForResponse(response => response.url().endsWith('/audio/' + name + '.mp3'))
    await press(byName(page, name))
    await expect(page.getByText(call, { exact: true })).toBeVisible()
    expect((await fetched).ok()).toBe(true)
  }
  await expect(page.locator('.talking')).toHaveCount(1)
})

test('garden saves each planting stage and can grow again', async ({ page }) => {
  await press(byName(page, 'My Garden'))
  await press(byName(page, 'Plant a seed 1'))
  await press(byName(page, 'Water the seed 1'))
  await page.reload()
  await expect(byName(page, 'Water the sprout 1')).toBeVisible()
  await press(byName(page, 'Water the sprout 1'))
  await press(byName(page, 'Water the bud 1'))
  for (const pot of [2, 3]) {
    for (const label of ['Plant a seed', 'Water the seed', 'Water the sprout', 'Water the bud']) {
      await press(byName(page, label + ' ' + pot))
    }
  }
  await expect(page.locator('.visitor')).toHaveCount(3)
  const again = byName(page, 'Again')
  await expect(again).toBeEnabled()
  const box = (await again.boundingBox())!
  const viewport = page.viewportSize()!
  expect(box.width).toBeGreaterThanOrEqual(150)
  expect(box.height).toBeGreaterThanOrEqual(60)
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2)
  expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(viewport.height * .1)
  await press(again)
  await expect(page.getByRole('button', { name: /^Plant a seed/ })).toHaveCount(3)
  await expect(again).toBeHidden()
})

async function painted(page: Page) {
  return page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data.some(value => value !== 0)
  })
}

test('painting survives rotation and reload, with reversible clear, undo and stamps', async ({ page }) => {
  await press(byName(page, 'Little Artist'))
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await press(byName(page, 'green'))
  if (test.info().project.use.hasTouch) await canvas.tap()
  else {
    const box = (await canvas.boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 25)
    await page.mouse.down()
    await page.mouse.move(box.x + 156, box.y + 190, { steps: 12 })
    await page.mouse.up()
  }
  await expect.poll(() => painted(page)).toBe(true)
  await press(byName(page, 'Undo'))
  await expect.poll(() => painted(page)).toBe(false)
  await press(byName(page, 'Redo'))
  await expect.poll(() => painted(page)).toBe(true)
  await press(byName(page, 'Clear picture'))
  await expect.poll(() => painted(page)).toBe(false)
  await press(byName(page, 'Undo'))
  await expect.poll(() => painted(page)).toBe(true)
  await press(byName(page, 'Clear picture'))
  await press(byName(page, 'star stamp'))
  await press(canvas)
  await expect.poll(() => painted(page)).toBe(true)
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await expect.poll(() => painted(page)).toBe(true)
  await press(byName(page, 'Home'))
  await press(byName(page, 'Little Artist'))
  await page.reload()
  await expect.poll(() => painted(page)).toBe(true)
})

test('production game and its art and audio work offline from a project subdirectory', async ({ page, context }) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
    }
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
  const clips = await page.evaluate(async () => {
    const { scope } = await navigator.serviceWorker.ready
    const name = (await caches.keys()).find(key => key.startsWith('play-garden:' + scope + ':'))!
    const files = await (await caches.open(name)).keys()
    return files.filter(file => file.url.startsWith(scope + 'audio/'))
      .map(file => file.url.split('/').pop()).sort()
  })
  expect(clips).toEqual(['bloop', 'chirp', 'cow', 'crackle', 'crunch', 'ding', 'duck', 'hen', 'horse', 'launch',
    'pig', 'pop', 'sheep', 'tap', 'water'].map(clip => clip + '.mp3'))
  for (const game of games) {
    await press(byName(page, game))
    await expect(page.getByRole('heading')).toHaveText(game)
    await page.evaluate(async () => Promise.all(Array.from(document.images, img => img.decode())))
    await press(byName(page, 'Home'))
  }
  const audioDuration = await page.evaluate(async () => {
    const audio = new AudioContext()
    const raw = await (await fetch('./audio/chirp.mp3')).arrayBuffer()
    const data = await audio.decodeAudioData(raw)
    await audio.close()
    return data.duration
  })
  expect(audioDuration).toBeGreaterThan(1)
})
