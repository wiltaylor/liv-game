import { button, el, icon } from './ui'

// Parent controls share the same menu-only dialog, including Back and Escape.
export function appDialog(heading: string) {
  const dialog = el('dialog', 'install-dialog')
  const card = el('div', 'install-card')
  const close = button('Close', 'install-close', () => dialog.close())
  close.innerHTML = icon('close')
  const koala = el('img', 'install-icon')
  koala.src = './icon-192.png'
  koala.alt = ''
  const title = el('h2', '', heading)
  const instructions = el('div', 'install-instructions')
  instructions.setAttribute('aria-live', 'polite')
  dialog.setAttribute('aria-label', heading)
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
  return { dialog, instructions }
}
