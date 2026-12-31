import { expect, test, type Page } from '@playwright/test'

async function press(page: Page, name: string) {
  const control = page.getByRole('button', { name, exact: true })
  if (test.info().project.use.hasTouch) await control.tap()
  else await control.click()
}

test('build a town by tapping, replant trees, undo, rotate and revisit offline', async ({ page, context }) => {
  await page.goto('./#town')
  await expect(page.locator('.roads')).toBeVisible()
  await expect(page.locator('.driver')).toHaveCount(3)
  await expect(page.locator('.build-here')).toHaveCount(6)
  const plots = page.locator('.plot')
  const names = ['House', 'Fruit shop', 'School', 'Fire station', 'Ice cream shop', 'Playground', 'Farm', 'Bakery']
  for (const [i, name] of names.entries()) {
    await press(page, name)
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true')
    if (test.info().project.use.hasTouch) await plots.nth(i).tap()
    else await plots.nth(i).click()
    await expect(plots.nth(i)).toHaveAccessibleName(name + ' ' + (i + 1))
  }
  await expect(page.locator('.build-here')).toHaveCount(0)
  await press(page, 'Trees')
  await press(page, 'Bakery 8')
  await expect(plots.nth(7)).toHaveAccessibleName('Open plot 8')
  await press(page, 'Undo building')
  await expect(plots.nth(7)).toHaveAccessibleName('Bakery 8')
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await press(page, 'House')
  await press(page, 'School 3')
  await expect(plots.nth(2)).toHaveAccessibleName('House 3')
  await press(page, 'Undo building')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  await context.setOffline(true)
  await page.reload()
  await expect(plots).toHaveCount(names.length)
  for (const [i, name] of names.entries()) {
    await expect(plots.nth(i)).toHaveAccessibleName(name + ' ' + (i + 1))
  }
  await press(page, 'Home')
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.locator('.driver, .drag-building')).toHaveCount(0)
})

test('a building can be dragged onto a plot and undone in one step', async ({ page }) => {
  await page.goto('./#town')
  const card = page.getByRole('button', { name: 'Bakery', exact: true })
  const plot = page.locator('.plot').nth(4)
  await card.dragTo(plot, { steps: 6 })
  await expect(plot).toHaveAccessibleName('Bakery 5')
  await expect(page.locator('.drag-building')).toBeHidden()
  await press(page, 'Undo building')
  await expect(plot).toHaveAccessibleName('Open plot 5')
  await expect(page.getByRole('button', { name: 'Undo building' })).toBeDisabled()
})

test('a driver parks, visits the farm and takes apples along the road', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#town')
  await press(page, 'Open plot 2')
  const visitor = page.locator('.driver[data-visit="farm"]')
  await expect(visitor).toHaveCount(1)
  const driver = page.locator('[data-driver="' + await visitor.getAttribute('data-driver') + '"]')
  await expect(driver.locator('.walker')).toBeVisible()
  await expect(driver.locator('.car .parked:visible')).toHaveCount(1)
  await expect(driver.locator('.car img:visible')).toHaveCount(1)
  await expect(driver.locator('.parcel img')).toHaveAttribute('data-item', 'apples')
  await expect(driver.locator('.walker')).toBeHidden()
  await expect(driver.locator('.car .parked:visible')).toHaveCount(0)
  await expect(driver.locator('.parcel')).toBeVisible()
  const origin = await driver.getAttribute('style')
  await expect.poll(() => driver.getAttribute('style')).not.toBe(origin)
})
