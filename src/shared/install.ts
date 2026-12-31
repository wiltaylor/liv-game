import { appDialog } from './app-dialog'
import { updateButton } from './update'
import { button, el, icon } from './ui'

// Chromium supplies a single-use prompt. Safari offers installation through Share.
interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const android = /Android/.test(navigator.userAgent)
const standalone = matchMedia('(display-mode: standalone), (display-mode: minimal-ui)')
const fullscreen = matchMedia('(display-mode: fullscreen)')
const appleApp = Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
let installed = false
let pending: InstallPrompt | undefined

export const installButton = button('Install Play Garden', 'round install', () => {
  document.body.append(dialog)
  showInstructions()
  dialog.showModal()
})
installButton.innerHTML = icon('install') + '<span>Install</span>'
installButton.setAttribute('aria-haspopup', 'dialog')

// Some platforms launch installed games in a window and require a tap for full screen.
export const fullscreenButton = button('', 'round fullscreen', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    // Keep the current window playable if the OS declines full screen.
  }
})

const { dialog, instructions } = appDialog('Install Play Garden')

function showInstructions() {
  const note = el('p', 'install-note', 'Open the app once while online to save the games for offline play.')
  if (pending) {
    const confirm = button('Install app', 'install-confirm', requestInstall)
    confirm.textContent = 'Install app'
    instructions.replaceChildren(note, confirm)
    return
  }

  const steps = el('ol', 'install-steps')
  steps.innerHTML = appleMobile
    ? `<li>In Safari, tap <strong>Share</strong> ${icon('share')}.</li>
       <li>Choose <strong>Add to Home Screen</strong>. Tap <strong>View More</strong> if needed.</li>
       <li>Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li>`
    : `<li>In Chrome, tap the <strong>⋮</strong> menu.</li>
       <li>Choose <strong>Install and create shortcut</strong> or <strong>Add to Home screen</strong>.</li>
       <li>Tap <strong>Install</strong>.</li>`
  instructions.replaceChildren(steps, note)
}

async function requestInstall() {
  if (!pending) return
  const prompt = pending
  pending = undefined
  dialog.close()
  refresh()
  try {
    await prompt.prompt()
    if ((await prompt.userChoice).outcome === 'accepted') installed = true
  } catch {
    // The browser can withdraw the prompt. Keep manual steps available on phones.
  }
  refresh()
}

function refresh() {
  const inApp = appleApp || standalone.matches
  const expanded = Boolean(document.fullscreenElement)
  updateButton.hidden = !import.meta.env.PROD || !navigator.serviceWorker || !(inApp || fullscreen.matches || expanded)
  fullscreenButton.hidden = !document.fullscreenEnabled || (!expanded && (!inApp || fullscreen.matches))
  fullscreenButton.innerHTML = icon(expanded ? 'shrink' : 'expand')
  fullscreenButton.setAttribute('aria-label', expanded ? 'Exit full screen' : 'Enter full screen')
  installButton.hidden = installed || inApp || fullscreen.matches || expanded || !window.isSecureContext || !dialog.showModal
    || (!pending && !appleMobile && !android)
  if (!dialog.open) return
  if (installButton.hidden) dialog.close()
  else showInstructions()
}

window.addEventListener('beforeinstallprompt', event => {
  if (!dialog.showModal) return
  event.preventDefault()
  pending = event as InstallPrompt
  refresh()
})
window.addEventListener('appinstalled', () => {
  installed = true
  pending = undefined
  refresh()
})
standalone.addEventListener('change', refresh)
fullscreen.addEventListener('change', refresh)
document.addEventListener('fullscreenchange', refresh)
refresh()
