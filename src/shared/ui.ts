const icons = {
  dice: '<g transform="rotate(-13 16 16)"><rect x="3" y="3" width="26" height="26" rx="6" fill="#9950b4" stroke="#713881" stroke-width="2"/><g stroke="none" fill="white"><circle cx="10" cy="10" r="2.6"/><circle cx="22" cy="10" r="2.6"/><circle cx="16" cy="16" r="2.6"/><circle cx="10" cy="22" r="2.6"/><circle cx="22" cy="22" r="2.6"/></g></g>',
  gallery: '<rect x="3" y="3" width="10" height="10" rx="2"/><rect x="19" y="3" width="10" height="10" rx="2"/><rect x="3" y="19" width="10" height="10" rx="2"/><rect x="19" y="19" width="10" height="10" rx="2"/>',
  previous: '<path d="m20 6-10 10 10 10" stroke-width="5"/>',
  next: '<path d="m12 6 10 10-10 10" stroke-width="5"/>',
  page: '<path fill="#fffdf5" d="M5 5q0-2 2-2h12l8 8v16q0 2-2 2H7q-2 0-2-2Z"/><path d="M18 4v8h8M11 20h10m-5-5v10"/>',
  book: '<path fill="#fff" d="M2 6Q9 3 16 8q7-5 14-2v20q-7-3-14 1Q9 23 2 26Z"/><path d="M16 8v19"/>',
  favourite: '<path stroke-width="2.3" d="M14 4q2-4 4 0l3.2 6.6 7.2 1q4 .6 1 3.5l-5.1 5.1 1.2 7.1q.7 4-3 2L16 26l-6.5 3.3q-3.7 2-3-2l1.2-7.1-5.1-5.1q-3-2.9 1-3.5l7.2-1Z"/>',
  eraser: '<g stroke="#754751" stroke-width="2.2"><path fill="#ff8da6" d="m3 18 13-14q2-2 4 0l8 7q2 2 0 4L16 28H10L3 22q-2-2 0-4Z"/><path fill="#ffedd4" d="m3 18 4-4 12 11-3 3h-6l-7-6q-2-2 0-4Z"/><path d="M16 28h13"/></g>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="16" r="3.5"/><circle cx="16" cy="16" r="3.5"/><circle cx="27" cy="16" r="3.5"/></g>',
  update: '<path d="M4 14a12 12 0 0 1 21-6l3 4M28 4v8h-8M28 18A12 12 0 0 1 7 24l-3-4M4 28v-8h8"/>',
  expand: '<path d="M12 5H5v7M20 5h7v7M5 20v7h7m8 0h7v-7"/>',
  shrink: '<path d="M5 12h7V5m15 7h-7V5M5 20h7v7m15-7h-7v7"/>',
  install: '<path d="M16 3v17m-7-7 7 7 7-7M5 20v5q0 3 3 3h16q3 0 3-3v-5"/>',
  share: '<path stroke-width="2.5" d="M16 19V3m-6 6 6-6 6 6m-1 5h4q2 0 2 2v11q0 2-2 2H7q-2 0-2-2V16q0-2 2-2h4"/>',
  close: '<path stroke-width="4" d="m8 8 16 16M24 8 8 24"/>',
  sound: '<path fill="currentColor" d="M3 11q0-2 2-2h4l6-5q2-1 2 1v22q0 2-2 1l-6-5H5q-2 0-2-2z"/><path d="M21 11q4 5 0 10m3.8-14q8 9 0 18"/>',
  muted: '<path fill="currentColor" d="M3 11q0-2 2-2h4l6-5q2-1 2 1v22q0 2-2 1l-6-5H5q-2 0-2-2z"/><path d="m22 12 7 8m0-8-7 8"/>',
  home: '<path fill="currentColor" stroke-width="2" d="M2.5 15 14 4q2-2 4 0l11.5 11q1.5 2-1 2H26v9q0 2-2 2h-5v-8h-6v8H8q-2 0-2-2v-9H3.5q-2.5 0-1-2Z"/>',
  undo: '<path d="M12 5 4 12l8 7M6 12h11q11 0 11 8t-11 7h-5"/>',
  redo: '<path d="m20 5 8 7-8 7m6-7H15Q4 12 4 20t11 7h5"/>',
  clear: '<path d="M4 7h24m-16 0V4h8v3M7 8l1.5 19q.2 2 3 2h9q3 0 3-2L25 8m-12 5 .5 10m5-10L18 23"/>',
  again: '<path d="M27 14a11 11 0 1 0-1 8M27 5v10H17"/>',
  tick: '<path stroke="white" stroke-width="4.5" d="m6 16 7 7L26 9"/>',
  hand: '<path fill="#fff9e6" stroke="#774b38" stroke-width="2" d="M9 17V5c0-4.6 5.5-4.6 5.5 0v8q2-3 5-1 4-2 5 2 5-1 4 6l-2 8q-.6 2-3 2h-9q-2 0-4-2L3 19c-2-3 1.2-6 4-3l2 2z"/>',
}

export function icon(name: keyof typeof icons) {
  return '<svg viewBox="0 0 32 32" aria-hidden="true" width="32" height="32" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + icons[name] + '</svg>'
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
  const node = document.createElement(tag)
  node.className = className
  if (text) node.textContent = text
  return node
}

export function button(label: string, className: string, action?: () => void) {
  const node = el('button', className)
  node.type = 'button'
  node.setAttribute('aria-label', label)
  if (action) node.addEventListener('click', action)
  return node
}

// Navigation, settings and destructive actions still require a full tap.
export function pictureButton(label: string, className: string, action?: () => void) {
  const node = button(label, className, action)
  node.dataset.picture = ''
  return node
}

function nearbyPicture(root: HTMLElement, touch: Touch) {
  let nearest: HTMLButtonElement | undefined
  let distance = 12
  for (const picture of root.querySelectorAll<HTMLButtonElement>('button[data-picture]')) {
    const box = picture.getBoundingClientRect()
    if (!box.width || !box.height) continue
    const dx = Math.max(0, box.left - touch.clientX, touch.clientX - box.right)
    const dy = Math.max(0, box.top - touch.clientY, touch.clientY - box.bottom)
    const gap = Math.hypot(dx, dy)
    if (gap < distance && getComputedStyle(picture).pointerEvents !== 'none') {
      nearest = picture
      distance = gap
    }
  }
  return nearest
}

export function enablePictureTouches(root: HTMLElement) {
  root.addEventListener('touchstart', event => {
    if (!event.cancelable || !(event.target instanceof Element)) return
    const direct = event.target.closest<HTMLElement>('button, canvas')
    if (direct && !direct.hasAttribute('data-picture')) return
    const picture = direct ?? nearbyPicture(root, event.changedTouches[0])
    if (!picture) return
    // Sliding or resting a second finger on screen can cancel a browser click.
    // Act on contact and suppress the later click so each touch plays once.
    event.preventDefault()
    picture.click()
  }, { passive: false })
}

export function image(name: string, className = '', alt = '') {
  const img = el('img', className)
  img.src = './art/' + name + '.webp'
  img.alt = alt
  img.draggable = false
  return img
}

export function shuffle<T>(items: readonly T[]) {
  const list = [...items]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

export function animate(node: HTMLElement, name: string) {
  node.classList.remove(name)
  void node.offsetWidth
  node.classList.add(name)
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function burst(target: HTMLElement, motif = 'stars', count = 10) {
  const box = target.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const colours = ['#ffcd30', '#ff7f9c', '#6fdeb3', '#fff9c4', '#ae8bf9']
  const parent = document.getElementById('effects')!
  if (parent.childElementCount > 50) return
  const still = reducedMotion.matches
  for (let i = 0; i < count; i++) {
    const piece = el('i', 'spark ' + motif)
    piece.style.backgroundColor = colours[i % colours.length]
    const angle = Math.PI * 2 * (i + Math.random() / 2) / count
    const radius = Math.min(167, Math.max(56, box.width * 0.7)) * (0.85 + Math.random() * 0.4)
    const dx = Math.cos(angle) * radius
    const dy = Math.sin(angle) * radius
    piece.style.left = x + (still ? dx : 0) + 'px'
    piece.style.top = y + (still ? dy : 0) + 'px'
    parent.append(piece)
    const frames = still ? [{ opacity: 1 }, { opacity: 0 }] : [
      { transform: 'scale(.4)', opacity: 0 },
      { transform: 'translate(' + dx * .72 + 'px,' + (dy * .72 - 15) + 'px) scale(1.1) rotate(58deg)', opacity: 1, offset: .34 },
      { transform: 'translate(' + dx + 'px,' + (dy + 15) + 'px) scale(.45) rotate(140deg)', opacity: 0 },
    ]
    const animation = piece.animate(frames, { duration: 580 + Math.random() * 310, easing: 'ease-out' })
    animation.onfinish = () => piece.remove()
  }
}
