import './artist.css'
import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { read, save } from '../shared/storage'
import { animate, burst, button, el, icon, image, pictureButton } from '../shared/ui'
import { blank, openBook, paints, stampName, stamps, visible, type Point, type Sketchbook, type Stroke } from './sketchbook'

const recentKey = 'recent-stamps'
const stampCount = 5
const stampSize = .23
const brushSize = .056

// All strokes share a centre and a unit of length. The first sheet's short
// edge is one unit. After rotation, the new viewport may cover more of the
// same page. Its span keeps paint, stamps and erasures aligned at any zoom.
function dimensions({ ratio, span = 1 }: Stroke) {
  return { w: span * Math.max(1, ratio), h: span * Math.max(1, 1 / ratio) }
}

function paperSize(strokes: Stroke[]) {
  if (!strokes.length) return { w: 1, h: 1 }
  const paper = dimensions(strokes[0])
  // Grow the sheet only for marks made outside the original paper. Simply
  // turning the phone or rubbing something out mustn't shrink the picture.
  for (const stroke of strokes) {
    if (stroke.tool === 'eraser') continue
    const { w, h } = dimensions(stroke)
    if (w <= paper.w && h <= paper.h) continue
    const pad = Math.min(w, h) * (stamps.includes(stroke.tool) ? stampSize : brushSize)
    for (const [x, y] of stroke.points) {
      paper.w = Math.max(paper.w, Math.min(w, Math.abs(2 * x - 1) * w + pad))
      paper.h = Math.max(paper.h, Math.min(h, Math.abs(2 * y - 1) * h + pad))
    }
  }
  return paper
}

export function paint(scene: Scene) {
  void openBook().then(book => {
    if (!scene.abort.signal.aborted) start(scene, book)
  })
}

function start(scene: Scene, book: Sketchbook) {
  const workshop = el('div', 'workshop')
  const binding = el('div', 'sketchbook')
  const toolbar = el('div', 'bookbar')
  const paper = el('div', 'paper')
  const canvas = el('canvas', '')
  canvas.setAttribute('aria-label', 'Draw with a finger or mouse')
  const ctx = canvas.getContext('2d')!
  const palette = el('div', 'palette')
  const colours = el('div', 'tools colours')
  const stickers = el('div', 'tools stickers')
  const history = el('div', 'history')
  const pager = el('div', 'pager')
  const art = new Map<string, HTMLImageElement>()
  const active = new Map<number, Stroke>()
  const signal = scene.abort.signal
  let selected = 'pink'
  let width = 0
  let height = 0
  let unit = 1
  let dirty = false

  // A scrolling chooser uses regular clicks so a swipe can't select an item.
  const chooser = el('dialog', 'picture-picker')
  const title = el('h2', '')
  title.id = 'picker-title'
  chooser.setAttribute('aria-labelledby', title.id)
  const close = button('Close', 'round picker-close', () => chooser.close())
  close.innerHTML = icon('close')
  const download = button('Download starred picture', 'round picker-download', savePicture)
  download.title = 'Download starred picture'
  download.innerHTML = icon('install')
  const grid = el('div', 'picture-list')
  const heading = el('header', 'picker-heading')
  heading.append(download, title, close)
  chooser.append(heading, grid)
  chooser.addEventListener('click', e => { if (e.target === chooser) chooser.close() })
  chooser.addEventListener('close', () => {
    if (!chooser.open) {
      chooser.remove()
      grid.replaceChildren()
    }
  })

  function showPicker(name: string, kind: string) {
    title.textContent = name
    grid.className = 'picture-list ' + kind
    download.hidden = kind !== 'picture-pages' || !book.current.starred
    document.body.append(chooser)
    chooser.showModal()
    grid.scrollTop = 0
  }

  function commit() {
    if (!dirty) return
    dirty = false
    book.changed()
    refresh()
  }

  function refresh() {
    const page = book.current
    const index = book.pages.indexOf(page)
    const empty = blank(page)
    undo.disabled = page.starred || !page.actions.length
    forward.disabled = page.starred || !page.redo.length
    clear.disabled = page.starred || empty
    previous.disabled = index === 0
    next.disabled = index === book.pages.length - 1
    add.disabled = next.disabled && empty
    star.disabled = empty
    star.setAttribute('aria-pressed', String(page.starred))
    star.setAttribute('aria-label', page.starred ? 'Unstar picture' : 'Star picture')
    star.title = page.starred ? 'Starred. Drawing will make a copy.' : 'Keep this picture'
    count.textContent = (index + 1) + ' / ' + book.pages.length
    pages.setAttribute('aria-label', 'My pictures, page ' + (index + 1) + ' of ' + book.pages.length)
    warning.hidden = !book.unsaved
  }

  function turn(change: () => void) {
    if (active.size) return
    commit()
    change()
    scene.clearHint()
    sound.effect('tap')
    render()
    refresh()
    animate(paper, 'turn')
  }

  function edit(label: string, glyph: 'undo' | 'redo' | 'clear', doAction: () => void) {
    const control = button(label, 'round edit', () => {
      if (active.size || book.current.starred) return
      sound.effect('tap')
      doAction()
      render()
      dirty = true
      commit()
    })
    control.innerHTML = icon(glyph)
    history.append(control)
    return control
  }
  const undo = edit('Undo', 'undo', () => book.current.redo.push(book.current.actions.pop()!))
  const forward = edit('Redo', 'redo', () => book.current.actions.push(book.current.redo.pop()!))
  const clear = edit('Clear picture', 'clear', () => {
    book.current.actions.push('clear')
    book.current.redo.length = 0
  })

  const star = button('Star picture', 'keep-picture', () => {
    if (active.size || blank(book.current)) return
    book.current.starred = !book.current.starred
    if (book.current.starred) burst(star)
    sound.effect(book.current.starred ? 'ding' : 'tap')
    dirty = true
    commit()
  })
  star.innerHTML = icon('favourite')
  const add = button('New page', 'new-page', () => turn(() => book.newPage()))
  add.title = 'New page'
  add.innerHTML = icon('page')
  const previous = button('Previous page', 'turn-page', () => step(-1))
  const next = button('Next page', 'turn-page', () => step(1))
  previous.innerHTML = icon('previous')
  next.innerHTML = icon('next')
  const pages = button('My pictures', 'show-pages', showPages)
  pages.title = 'My pictures'
  pages.setAttribute('aria-haspopup', 'dialog')
  pages.innerHTML = icon('book')
  const count = el('span', '')
  count.setAttribute('aria-live', 'polite')
  pages.append(count)
  pager.append(previous, pages, next)
  toolbar.append(star, pager, add, history)
  const warning = el('div', 'save-warning', 'This browser couldn’t save your changes. Keep the game open.')
  warning.setAttribute('role', 'status')
  book.onSaveError = () => { warning.hidden = false }

  function step(direction: number) {
    const page = book.pages[book.pages.indexOf(book.current) + direction]
    if (page) turn(() => book.goTo(page))
  }
  window.addEventListener('keydown', event => {
    if (chooser.open || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }, { signal })

  function showPages() {
    if (active.size) return
    grid.replaceChildren()
    for (const [i, page] of book.pages.entries()) {
      const item = button('Page ' + (i + 1) + (page.starred ? ', starred' : ''), 'page-preview', () => {
        chooser.close()
        turn(() => book.goTo(page))
      })
      if (page === book.current) item.setAttribute('aria-current', 'page')
      const preview = el('canvas', '')
      preview.width = 280
      preview.height = 210
      const label = el('span', 'page-number', String(i + 1))
      item.append(preview, label)
      if (page.starred) item.insertAdjacentHTML('beforeend', icon('favourite'))
      grid.append(item)
      const strokes = visible(page)
      const paintPreview = () => {
        const context = preview.getContext('2d')!
        paintSheet(context, strokes, 280, 210)
        if (page === book.current && page.starred) {
          download.disabled = strokes.some(s => stamps.includes(s.tool) && !art.get(s.tool)?.naturalWidth)
        }
      }
      paintPreview()
      for (const name of new Set(strokes.map(stroke => stroke.tool))) {
        const sticker = art.get(name)
        if (sticker && !sticker.complete) sticker.addEventListener('load', paintPreview, { once: true })
      }
    }
    showPicker('My pictures', 'picture-pages')
    grid.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }

  // Keep a copy outside browser storage. Use the original paper shape even
  // if the phone has been rotated since the picture was made.
  function savePicture() {
    const strokes = visible(book.current)
    if (!book.current.starred || !strokes.length) return
    const { w, h } = paperSize(strokes)
    const ratio = w / h
    const png = el('canvas', '')
    png.width = Math.round(1800 * Math.min(1, ratio))
    png.height = Math.round(1800 * Math.min(1, 1 / ratio))
    const context = png.getContext('2d')!
    paintSheet(context, strokes, png.width, png.height)
    context.globalCompositeOperation = 'destination-over'
    context.fillStyle = '#fffefa'
    context.fillRect(0, 0, png.width, png.height)
    const link = el('a', '')
    link.download = 'play-garden-' + (book.pages.indexOf(book.current) + 1) + '.png'
    link.href = png.toDataURL()
    link.click()
  }

  const remembered = (read(recentKey) ?? '').split(',').filter(name => stamps.includes(name))
  const recent = [...new Set([...remembered, ...stamps])].slice(0, stampCount)

  function select(name: string) {
    selected = name
    for (const tool of palette.querySelectorAll('button[data-tool]')) {
      tool.setAttribute('aria-pressed', String(tool.getAttribute('data-tool') === name))
    }
    canvas.classList.toggle('erasing', name === 'eraser')
  }

  function selectStamp(name: string) {
    const index = recent.indexOf(name)
    if (index !== -1) recent.splice(index, 1)
    recent.unshift(name)
    recent.length = stampCount
    save(recentKey, recent.join(','))
    showRecent()
    select(name)
    sound.effect('pop')
  }

  function showStamps() {
    grid.replaceChildren()
    for (const name of stamps) {
      const item = button(stampName(name) + ' stamp', 'stamp-option', () => {
        chooser.close()
        selectStamp(name)
      })
      item.setAttribute('aria-pressed', String(selected === name))
      item.append(image(name))
      grid.append(item)
    }
    showPicker('Pick a stamp', 'stamp-list')
  }

  for (const [name, colour] of Object.entries(paints)) {
    const swatch = pictureButton(name, 'swatch', () => {
      select(name)
      sound.effect('bloop')
    })
    swatch.dataset.tool = name
    swatch.style.setProperty('--paint', colour)
    swatch.innerHTML = icon('tick')
    colours.append(swatch)
  }
  const eraser = pictureButton('Eraser', 'eraser', () => {
    select('eraser')
    sound.effect('tap')
  })
  eraser.dataset.tool = 'eraser'
  eraser.innerHTML = icon('eraser')
  const more = button('More stamps', 'more-stamps', showStamps)
  more.setAttribute('aria-haspopup', 'dialog')
  more.innerHTML = icon('more') + '<span>More</span>'
  const shortcuts = Array.from({ length: stampCount }, (_, i) => {
    const swatch = pictureButton('', 'stamp', () => selectStamp(recent[i]))
    stickers.append(swatch)
    return swatch
  })
  function showRecent() {
    for (const [i, swatch] of shortcuts.entries()) {
      const name = recent[i]
      if (swatch.dataset.tool === name) continue
      swatch.dataset.tool = name
      swatch.setAttribute('aria-label', stampName(name) + ' stamp')
      swatch.replaceChildren(image(name))
    }
  }
  showRecent()
  stickers.append(more, eraser)
  palette.append(colours, stickers)
  select(selected)
  const rings = el('span', 'rings')
  for (let i = 0; i < 8; i++) rings.append(el('i', ''))
  paper.append(canvas, rings)
  binding.append(toolbar, paper, warning)
  workshop.append(binding, palette)
  scene.stage.append(workshop)

  function draw(context: CanvasRenderingContext2D, stroke: Stroke, width: number, height: number, scale: number, lastOnly = false) {
    const { points, tool } = stroke
    const area = dimensions(stroke)
    const w = area.w * scale
    const h = area.h * scale
    const offsetX = (width - w) / 2
    const offsetY = (height - h) / 2
    const size = Math.min(w, h)
    const erase = tool === 'eraser'
    if (!erase && !Object.hasOwn(paints, tool)) {
      let sticker = art.get(tool)
      if (!sticker) {
        sticker = image(tool)
        art.set(tool, sticker)
        sticker.addEventListener('load', render, { once: true, signal })
      }
      if (sticker.naturalWidth) {
        const [x, y] = points[0]
        const factor = size * stampSize / Math.max(sticker.naturalWidth, sticker.naturalHeight)
        const sw = sticker.naturalWidth * factor
        const sh = sticker.naturalHeight * factor
        context.drawImage(sticker, x * w + offsetX - sw / 2, y * h + offsetY - sh / 2, sw, sh)
      }
      return
    }
    if (erase) context.globalCompositeOperation = 'destination-out'
    else context.strokeStyle = paints[tool as keyof typeof paints]
    context.lineCap = context.lineJoin = 'round'
    context.lineWidth = size * (erase ? .13 : brushSize)
    context.beginPath()
    const start = lastOnly ? Math.max(0, points.length - 2) : 0
    const [x, y] = points[start]
    context.moveTo(x * w + offsetX, y * h + offsetY)
    if (points.length === 1) context.lineTo(x * w + offsetX + .01, y * h + offsetY)
    for (let i = start + 1; i < points.length; i++) {
      context.lineTo(points[i][0] * w + offsetX, points[i][1] * h + offsetY)
    }
    context.stroke()
    if (erase) context.globalCompositeOperation = 'source-over'
  }

  function paintSheet(context: CanvasRenderingContext2D, strokes: Stroke[], width: number, height: number) {
    context.clearRect(0, 0, width, height)
    const { w, h } = paperSize(strokes)
    const scale = Math.min(width / w, height / h)
    for (const stroke of strokes) draw(context, stroke, width, height, scale)
    return scale
  }

  function render() {
    unit = paintSheet(ctx, visible(book.current), width, height)
  }

  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect()
    if (w === 0 || h === 0) return
    const scale = Math.min(2, window.devicePixelRatio || 1)
    width = w
    height = h
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    render()
  }

  function point(event: PointerEvent): Point {
    const box = canvas.getBoundingClientRect()
    return [Math.round((event.clientX - box.left) / width * 4096) / 4096,
      Math.round((event.clientY - box.top) / height * 4096) / 4096]
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !width || (selected === 'eraser' && blank(book.current))) return
    canvas.setPointerCapture(event.pointerId)
    if (book.current.starred) book.copyFavourite()
    const stroke = { tool: selected, points: [point(event)], ratio: width / height, span: Math.min(width, height) / unit }
    book.current.actions.push(stroke)
    active.set(event.pointerId, stroke)
    book.current.redo.length = 0
    dirty = true
    draw(ctx, stroke, width, height, unit)
    sound.effect(stamps.includes(selected) ? 'pop' : 'tap')
  })
  canvas.addEventListener('pointermove', event => {
    const stroke = active.get(event.pointerId)
    if (!stroke || stamps.includes(stroke.tool)) return
    const next = point(event)
    const last = stroke.points.at(-1)!
    if (Math.hypot((next[0] - last[0]) * width, (next[1] - last[1]) * height) < 1) return
    stroke.points.push(next)
    dirty = true
    draw(ctx, stroke, width, height, unit, true)
  })
  canvas.addEventListener('lostpointercapture', event => {
    if (active.delete(event.pointerId) && !active.size) commit()
  })

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  refresh()
  scene.guide(() => !active.size && !chooser.open ? paper : undefined)
  document.addEventListener('visibilitychange', () => { if (document.hidden) commit() }, { signal })
  window.addEventListener('pagehide', commit, { signal })
  signal.addEventListener('abort', () => {
    observer.disconnect()
    chooser.close()
    chooser.remove()
    book.onSaveError = undefined
    commit()
  })
}
