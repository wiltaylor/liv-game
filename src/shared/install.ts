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
let installed = Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
let pending: InstallPrompt | undefined

export const installButton = button('Install Play Garden', 'round install', () => {
  document.body.append(dialog)
  showInstructions()
  dialog.showModal()
})
installButton.innerHTML = icon('install') + '<span>Install</span>'
installButton.setAttribute('aria-haspopup', 'dialog')

const dialog = el('dialog', 'install-dialog')
dialog.setAttribute('aria-labelledby', 'install-title')
const card = el('div', 'install-card')
const close = button('Close', 'install-close', () => dialog.close())
close.innerHTML = icon('close')
const koala = el('img', 'install-icon')
koala.src = './icon-192.png'
koala.alt = ''
const title = el('h2', '', 'Install Play Garden')
title.id = 'install-title'
const instructions = el('div', 'install-instructions')
card.append(close, koala, title, instructions)
dialog.append(card)
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
})
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.remove()
})
window.addEventListener('popstate', () => {
  if (dialog.open) dialog.close()
})

function showInstructions() {
  const note = el('p', 'install-note', 'Open the app once while online to save all six games for offline play.')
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
  installButton.hidden = installed || standalone.matches || !window.isSecureContext || !dialog.showModal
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
refresh()
