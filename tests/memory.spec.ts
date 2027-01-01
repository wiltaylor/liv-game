import { expect, test, type Locator, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const faces = (page: Page) => page.locator('.memory-front img').evaluateAll(items => items.map(item => item.getAttribute('src')!))

async function flip(tile: Locator) {
  if (test.info().project.use.hasTouch) await tile.tap()
  else await tile.click()
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error })
  await page.goto('./#memory')
  await expect(button(page, '2 pairs')).toHaveAttribute('aria-pressed', 'true')
})

test('two different pictures turn back over, and the koala can show the exact match', async ({ page }) => {
  const cards = page.locator('.memory-card')
  const fronts = page.locator('.memory-front:visible')
  await expect(cards).toHaveCount(4)
  await expect(fronts).toHaveCount(0)
  await expect(page.locator('.memory-back:visible')).toHaveCount(4)
  const order = await faces(page)
  const first = cards.first()
  const other = cards.nth(order.findIndex(face => face !== order[0]))
  const second = cards.nth(order.lastIndexOf(order[0]))
  await expect(first).toHaveAccessibleName('Card 1, face down')
  await flip(first)
  await flip(first)
  await expect(fronts).toHaveCount(1)
  await flip(other)
  await expect(fronts).toHaveCount(2)
  await second.evaluate(tile => (tile as HTMLButtonElement).click())
  await expect(fronts).toHaveCount(2)
  await expect(fronts).toHaveCount(0)
  await expect(page.locator('.matched')).toHaveCount(0)

  await flip(first)
  await button(page, 'Show me where to tap').click()
  await expect(second.locator('.hand')).toBeVisible()
  await flip(second)
  await expect(first).toBeDisabled()
  await expect(second).toBeDisabled()
  await expect(page.getByRole('status')).toHaveText('1 of 2 pairs')
  await expect(page.locator('.memory-stars .earned')).toHaveCount(1)
})

test('each size keeps its own shuffled order and matches across reloads and a new deal', async ({ page }) => {
  const cards = page.locator('.memory-card')
  const decks: string[][] = []
  for (const pairs of [2, 4, 6]) {
    await button(page, pairs + ' pairs').click()
    await expect(cards).toHaveCount(2 * pairs)
    const order = await faces(page)
    decks.push(order)
    expect(new Set(order).size).toBe(pairs)
    for (const face of order) expect(order.filter(item => item === face)).toHaveLength(2)
    await flip(cards.first())
    await flip(cards.nth(order.lastIndexOf(order[0])))
    await flip(cards.nth(order.findIndex(face => face !== order[0])))
  }
  await page.reload()
  await expect(button(page, '6 pairs')).toHaveAttribute('aria-pressed', 'true')
  for (const [i, pairs] of [2, 4, 6].entries()) {
    await button(page, pairs + ' pairs').click()
    expect(await faces(page)).toEqual(decks[i])
    await expect(page.locator('.memory-front:visible')).toHaveCount(2)
    await expect(page.locator('.memory-card.matched')).toHaveCount(2)
    await expect(page.getByRole('status')).toHaveText('1 of ' + pairs + ' pairs')
  }
  await button(page, 'New cards').click()
  await expect(page.locator('.memory-front:visible')).toHaveCount(0)
  expect((await faces(page)).some(face => decks[2].includes(face))).toBe(false)
  await button(page, '4 pairs').click()
  await expect(page.locator('.memory-card.matched')).toHaveCount(2)
})

test('a comparison cannot flip cards on a new board, which can be finished and replayed with the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const cards = page.locator('.memory-card')
  const first = await faces(page)
  await flip(cards.first())
  await flip(cards.nth(first.findIndex(face => face !== first[0])))
  await button(page, '4 pairs').click()
  const order = await faces(page)
  for (const face of new Set(order)) {
    await cards.nth(order.indexOf(face)).press('Space')
    await cards.nth(order.lastIndexOf(face)).press('Enter')
  }
  await expect(page.getByRole('status')).toHaveText('All matched!')
  const replay = button(page, 'Play again')
  await expect(page.locator('.memory-card.matched')).toHaveCount(8)
  await expect(page.locator('.memory-stars .earned')).toHaveCount(4)
  await button(page, 'Show me where to tap').click()
  await expect(replay.locator('.hand')).toBeVisible()
  await expect(page.locator('.memory-front:visible')).toHaveCount(8)
  await replay.press('Space')
  await expect(cards.first()).toBeFocused()
  await expect(page.locator('.memory-back:visible')).toHaveCount(8)
  await expect(page.getByRole('status')).toHaveText('Find the pairs')
  await expect(button(page, '6 pairs')).toBeVisible()
})
