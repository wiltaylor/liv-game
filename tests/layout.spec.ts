import { expect, test } from '@playwright/test'

test('menu, controls and play areas fit phones, tablets and landscape windows', async ({ page }) => {
  const viewports = [
    [320, 480], [320, 568], [375, 667], [390, 844], [430, 932], [540, 720],
    [768, 1024], [1024, 768], [480, 320], [568, 320], [844, 390], [1366, 768],
  ]
  await page.goto('./')
  for (const game of ['menu', 'bubbles', 'bunny', 'artist', 'farm', 'garden', 'shapes', 'parrot', 'town', 'xo']) {
    if (game !== 'menu') await page.evaluate(hash => { location.hash = hash }, game)
    await expect(page.locator('#app')).toHaveAttribute('data-page', game)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height })
      const problems = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        const issues = []
        for (const control of document.querySelectorAll<HTMLElement>('button:not([hidden]), canvas, h1')) {
          const { left, top, right, bottom, width, height } = control.getBoundingClientRect()
          const label = control.getAttribute('aria-label') || control.className
          if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1) {
            issues.push(label + ' clipped')
          }
          if (control.matches('button, canvas')) {
            if (Math.min(width, height) < 36) issues.push(label + ' too small')
            const hit = document.elementFromPoint(left + width / 2, top + height / 2)
            if (!control.contains(hit)) issues.push(label + ' obscured')
          }
        }
        return issues
      })
      expect(problems, game + ' at ' + width + '×' + height).toEqual([])
    }
  }
})

test('the speaker and Home work with motion on, even during a celebration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#shapes')
  await page.getByRole('button', { name: 'star', exact: true }).click()
  await expect(page.locator('.flying')).toBeAttached()
  await page.getByRole('button', { name: 'Mute sound' }).click()
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
  await expect(page.locator('.flying, .spark')).toHaveCount(0)
})
