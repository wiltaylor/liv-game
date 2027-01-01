import { devices, expect, test, type Page } from '@playwright/test'

const install = (page: Page) => page.getByRole('button', { name: 'Install Play Garden' })

test('the installed app has its own identity, launch path and working home screen icons', async ({ page, browserName }) => {
  await page.goto('./')
  const app = await page.evaluate(async () => {
    const manifestURL = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href
    const manifest = await (await fetch(manifestURL)).json()
    const icons = manifest.icons.map(({ src }: { src: string }) => new URL(src, manifestURL).href)
    icons.push(document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')!.href)
    const sizes = await Promise.all(icons.map(async (src: string) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    }))
    return {
      id: new URL(manifest.id, location.origin).href,
      start: new URL(manifest.start_url, manifestURL).href,
      scope: new URL(manifest.scope, manifestURL).href,
      display: manifest.display,
      sizes,
    }
  })
  const url = page.url()
  expect(app).toMatchObject({ id: url, start: url, scope: url, display: 'fullscreen' })
  expect(app.sizes).toEqual(expect.arrayContaining([[180, 180], [192, 192], [512, 512]]))
  if (browserName === 'chromium') {
    const chrome = await page.context().newCDPSession(page)
    const { manifest, errors } = await chrome.send('Page.getAppManifest')
    expect(errors).toEqual([])
    expect(manifest).toMatchObject({ id: url, startUrl: url, scope: url, display: 'kFullscreen' })
  }
})

test('a launch mode upgrade keeps old bundles during refresh and leaves other apps alone', async ({ page, context }) => {
  // Simulate an older tab that's still open when a new tab loads the update.
  const oldTab = await context.newPage()
  await oldTab.route('**/old-session', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await oldTab.goto('./old-session')
  const previous = await oldTab.evaluate(async () => {
    const scope = 'play-garden:' + new URL('./', location.href).href
    const first = await caches.open(scope + ':first')
    await first.put('./manifest.webmanifest', Response.json({ id: './', display: 'fullscreen' }))
    await first.put('./assets/first.js', new Response('first bundle'))
    const key = scope + ':old'
    const old = await caches.open(key)
    await old.put('./manifest.webmanifest', Response.json({ id: '/liv-game/', display: 'standalone' }))
    await old.put('./assets/old.js', new Response('old bundle'))
    await old.put('./audio/welcome.mp3', new Response('old narration'))
    await caches.open('play-garden:' + location.origin + '/another-game/:old')
    return key
  })
  await page.goto('./')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  const result = await page.evaluate(async () => ({
    keys: await caches.keys(),
    first: await (await caches.match('./assets/first.js'))?.text(),
    bundle: await (await caches.match('./assets/old.js'))?.text(),
    oldAudio: Boolean(await caches.match('./audio/welcome.mp3')),
  }))
  expect(result.keys).not.toContain(previous)
  expect(result.keys).toContain('play-garden:' + new URL(page.url()).origin + '/another-game/:old')
  expect(result.first).toBe('first bundle')
  expect(result.bundle).toBe('old bundle')
  expect(result.oldAudio).toBe(false)
})

test('only a windowed app offers a full screen button and games stay in full screen', async ({ page }) => {
  const enter = page.getByRole('button', { name: 'Enter full screen' })
  await page.goto('./')
  await expect(enter).toBeHidden()
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  await expect(install(page)).toBeHidden()
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await enter.click()
    const exit = page.getByRole('button', { name: 'Exit full screen' })
    await expect(exit).toBeVisible()
    await page.getByRole('button', { name: 'Cheeky Parrot' }).click()
    await expect(page.getByRole('heading')).toHaveText('Cheeky Parrot')
    expect(await page.evaluate(() => document.fullscreenElement === document.documentElement)).toBe(true)
    await page.getByRole('button', { name: 'Home' }).click()
    await exit.click()
    await expect(enter).toBeVisible()
  } else {
    await expect(enter).toBeHidden()
  }

  await page.addInitScript(() => {
    const match = window.matchMedia.bind(window)
    window.matchMedia = query => match(query === '(display-mode: fullscreen)' ? 'all' : query)
  })
  await page.reload()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(enter).toBeHidden()
  await expect(install(page)).toBeHidden()
})

test('parents can check for updates on the installed menu and retry after going offline', async ({ page, context }) => {
  const update = page.getByRole('button', { name: 'Check for updates' })
  await page.goto('./')
  await expect(update).toBeHidden()
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  await update.click()
  const dialog = page.getByRole('dialog', { name: 'Update Play Garden' })
  await expect(dialog).toContainText('up to date')
  await dialog.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Tiny Town' }).click()
  await expect(update).toBeHidden()
  await page.getByRole('button', { name: 'Home' }).click()
  await context.setOffline(true)
  await update.click()
  await expect(dialog).toContainText('still play offline')
  await context.setOffline(false)
  await dialog.getByRole('button', { name: 'Try again' }).click()
  await expect(dialog).toContainText('up to date')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test.describe('Android', () => {
  test.use({ userAgent: devices['Pixel 7'].userAgent })

  test('installation is opt-in, handles a delayed prompt and allows a retry after dismissal', async ({ page }) => {
    await page.goto('./')
    const offer = (outcome: 'accepted' | 'dismissed') => page.evaluate(result => {
      const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: async () => { document.title = result },
        userChoice: Promise.resolve({ outcome: result }),
      })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }, outcome)

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeHidden()
    await install(page).click()
    await expect(dialog).toContainText('Chrome')
    expect(await offer('dismissed')).toBe(true)
    const confirm = dialog.getByRole('button', { name: 'Install app' })
    await expect(confirm).toBeVisible()
    await expect(page).toHaveTitle('Olivia’s Play Garden')
    await confirm.click()
    await expect(page).toHaveTitle('dismissed')
    await expect(dialog).toBeHidden()
    await install(page).click()
    await expect(confirm).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: 'My Garden' }).click()
    expect(await offer('accepted')).toBe(true)
    await expect(install(page)).toBeHidden()
    await page.getByRole('button', { name: 'Home' }).click()
    await install(page).click()
    await confirm.click()
    await expect(page).toHaveTitle('accepted')
    await expect(install(page)).toBeHidden()
  })

  test('installing from the browser menu closes the instructions', async ({ page }) => {
    await page.goto('./')
    await install(page).click()
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(install(page)).toBeHidden()
  })
})

test.describe('Apple mobile devices', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent })

  test('shows the Safari steps and keeps the game accessible after closing', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('./')
    if (test.info().project.use.hasTouch) await install(page).tap()
    else await install(page).click()
    const dialog = page.getByRole('dialog', { name: 'Install Play Garden' })
    await expect(dialog).toContainText('Share')
    await expect(dialog).toContainText('Add to Home Screen')
    await expect(dialog).toContainText('Open as Web App')
    await expect(dialog).toBeInViewport({ ratio: .98 })
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(dialog).toBeInViewport({ ratio: .98 })
    await dialog.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Bubble Pop' }).click()
    await expect(install(page)).toBeHidden()
  })

  test('an iPad requesting desktop sites still gets Safari instructions', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperties(navigator, {
      userAgent: { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari' },
      platform: { value: 'MacIntel' },
      maxTouchPoints: { value: 5 },
    }))
    await page.goto('./')
    await install(page).click()
    await expect(page.getByRole('dialog')).toContainText('Add to Home Screen')
  })

  test('a home screen launch never offers to install again', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
    await page.goto('./')
    await expect(page.getByRole('navigation')).toBeVisible()
    await expect(install(page)).toBeHidden()
  })
})

test('an installed game waits for activation before offering to reopen', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('./')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  // Simulate a browser that announces the new controller during activation.
  await page.evaluate(() => {
    const worker = Object.assign(new EventTarget(), { state: 'activating' })
    Object.defineProperty(navigator.serviceWorker, 'controller', { value: worker })
    navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))
  })
  await expect(page.getByRole('button', { name: 'Check for updates' })).toBeVisible()
  await page.evaluate(() => {
    const worker = navigator.serviceWorker.controller!
    Object.assign(worker, { state: 'activated' })
    worker.dispatchEvent(new Event('statechange'))
  })
  await expect(page.getByRole('button', { name: 'Update ready' })).toBeVisible()
})

test('a new offline version waits for the menu and preserves the town and partly coloured pictures', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('./#colouring')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  const face = page.getByRole('button', { name: 'Face', exact: true })
  await face.press('Enter')
  await expect(face).toHaveAttribute('aria-description', 'pink')
  await page.getByRole('button', { name: 'Next picture' }).click()
  await page.getByRole('button', { name: 'Home' }).click()
  await page.getByRole('button', { name: 'Tiny Town' }).click()
  await page.getByRole('button', { name: 'Open plot 2' }).click()
  await page.evaluate(async () => {
    // A different worker URL triggers a real service worker change in this isolated browser.
    const changed = new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
    await navigator.serviceWorker.register('./sw.js?next')
    await changed
  })
  const ready = page.getByRole('button', { name: 'Update ready' })
  await expect(ready).toBeHidden()
  await expect(page.getByRole('button', { name: 'Fruit shop 2' })).toBeVisible()
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(ready).toBeVisible()
  await Promise.all([page.waitForEvent('load'), ready.click()])
  await page.getByRole('button', { name: 'Tiny Town' }).click()
  await expect(page.getByRole('button', { name: 'Fruit shop 2' })).toBeVisible()
  await page.getByRole('button', { name: 'Home' }).click()
  await page.getByRole('button', { name: 'Colouring In' }).click()
  await expect(page.locator('.colour-paper > svg')).toHaveAccessibleName('Cheeky Parrot')
  await page.getByRole('button', { name: 'Previous picture' }).click()
  await expect(face).toHaveAttribute('aria-description', 'pink')
  await expect(page.locator('.colour-paper [data-area]:not([fill="#ffffff"])')).toHaveCount(1)
})
