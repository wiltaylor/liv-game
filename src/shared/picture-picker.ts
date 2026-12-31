import './picture-picker.css'
import type { Scene } from './scene'
import { button, el, icon } from './ui'

// The drawing and colouring books share a scrollable picker. Use clicks for
// the tiles so a finger swiping through the pictures never selects one.
export function picturePicker(scene: Scene, downloadLabel: string, onDownload: () => void) {
  const chooser = el('dialog', 'picture-picker')
  const title = el('h2', '')
  title.id = 'picker-title'
  chooser.setAttribute('aria-labelledby', title.id)
  const close = button('Close', 'round picker-close', () => chooser.close())
  close.innerHTML = icon('close')
  const download = button(downloadLabel, 'round picker-download', onDownload)
  download.title = downloadLabel
  download.innerHTML = icon('install')
  const grid = el('div', 'picture-list')
  const heading = el('header', 'picker-heading')
  heading.append(download, title, close)
  chooser.append(heading, grid)
  chooser.addEventListener('click', e => { if (e.target === chooser) chooser.close() })
  chooser.addEventListener('close', () => {
    if (chooser.open) return
    chooser.remove()
    grid.replaceChildren()
    if (!scene.abort.signal.aborted) scene.hint()
  })
  scene.abort.signal.addEventListener('abort', () => {
    chooser.close()
    chooser.remove()
  })

  function showPicker(name: string, kind: string, canDownload = false) {
    scene.clearHint()
    title.textContent = name
    grid.className = 'picture-list ' + kind
    download.hidden = !canDownload
    document.body.append(chooser)
    chooser.showModal()
    grid.scrollTop = 0
    grid.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }
  return { chooser, grid, download, showPicker }
}

export function saveWarning() {
  const warning = el('div', 'save-warning', 'This browser couldn’t save your changes. Keep the game open.')
  warning.setAttribute('role', 'status')
  return warning
}
