import { appDialog } from './app-dialog'
import { button, el, icon } from './ui'

const { dialog, instructions } = appDialog('Update Play Garden')
export const updateButton = button('Check for updates', 'round install update', () => {
  if (newVersion) {
    location.reload()
    return
  }
  document.body.append(dialog)
  dialog.showModal()
  void check()
})
updateButton.innerHTML = icon('update') + '<span>Update</span>'
updateButton.title = 'Check for updates'
updateButton.hidden = true

const workers = navigator.serviceWorker
let current = workers?.controller
let newVersion = false
let registration: Promise<ServiceWorkerRegistration> | undefined

function register() {
  registration ??= workers.register('./sw.js', { updateViaCache: 'none' }).catch(error => {
    registration = undefined
    throw error
  })
  return registration
}

if (import.meta.env.PROD && workers) {
  window.addEventListener('load', () => {
    void register().catch(() => { /* The games still work online without an offline cache. */ })
  })

  workers.addEventListener('controllerchange', async () => {
    const next = workers.controller
    if (!next || current === next) return
    const previous = current
    current = next
    if (!previous) return
    // WebKit can change controllers before the worker finishes activating.
    // Reloading at that point can leave the new page stuck mid-activation.
    try {
      await activated(next)
    } catch {
      return
    }
    if (next !== current) return
    newVersion = true
    updateButton.classList.add('ready')
    updateButton.title = 'Update ready'
    updateButton.setAttribute('aria-label', 'Update ready')
    // Only a parent still checking on the menu requested an immediate reload.
    if (dialog.open) location.reload()
  })
}

function activated(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    function changed() {
      if (worker.state === 'activated') resolve()
      else if (worker.state === 'redundant') reject(new Error('Download failed'))
      else return
      worker.removeEventListener('statechange', changed)
    }
    worker.addEventListener('statechange', changed)
    changed()
  })
}

let checking = false
async function check() {
  if (checking) return
  checking = true
  const note = el('p', 'install-note', 'Checking for updates…')
  instructions.replaceChildren(note)
  try {
    if (!navigator.onLine) throw new Error('Offline')
    const app = await register()
    if (!app.installing && !app.waiting) await app.update()
    const download = app.installing ?? app.waiting ?? app.active
    if (download && download.state !== 'activated') {
      note.textContent = 'Downloading the games…'
      await activated(download)
    }
    if (newVersion) return
    const done = button('Done', 'install-confirm', () => dialog.close())
    done.textContent = 'Done'
    note.textContent = 'Play Garden is up to date.'
    instructions.append(done)
  } catch {
    note.textContent = navigator.onLine
      ? 'Couldn’t finish the update. You can keep playing.'
      : 'You can still play offline. Connect to the internet to check for updates.'
    const retry = button('Try again', 'install-confirm', check)
    retry.textContent = 'Try again'
    instructions.append(retry)
  } finally {
    checking = false
  }
}
