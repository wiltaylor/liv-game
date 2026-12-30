import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { button, el, icon, image } from '../shared/ui'
import { read, save } from '../shared/storage'

const paints = {
  red: '#fa5355', orange: '#ff922b', yellow: '#ffcf2c', green: '#40bf80',
  blue: '#3b9cf1', purple: '#9962df', pink: '#f565a9',
}
const stamps = ['heart', 'star', 'butterfly']
type Point = [number, number]
interface Stroke {
  tool: string
  points: Point[]
  ratio: number
}
type Action = Stroke | 'clear'
const storageKey = 'painting-v1'

function loadPainting(): Stroke[] {
  try {
    const data = JSON.parse(read(storageKey) ?? '[]')
    if (Array.isArray(data) && data.every(item =>
      (Object.hasOwn(paints, item.tool) || stamps.includes(item.tool)) &&
      Number.isFinite(item.ratio) && item.ratio > 0 &&
      Array.isArray(item.points) && item.points.length > 0 &&
      item.points.every((point: number[]) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))
    )) return data
  } catch {
    // A corrupt or older sketch should not prevent a new drawing.
  }
  return []
}

export function paint(scene: Scene) {
  const paper = el('div', 'paper')
  const canvas = el('canvas', '')
  canvas.setAttribute('aria-label', 'Draw with a finger or mouse')
  const ctx = canvas.getContext('2d')!
  const tools = el('div', 'tools')
  const history = el('div', 'history')
  const actions: Action[] = loadPainting()
  const redo: Action[] = []
  const brushes = new Map<string, HTMLButtonElement>()
  const stickers = new Map<string, HTMLImageElement>()
  const active = new Map<number, Stroke>()
  let selected = 'pink'
  let width = 0
  let height = 0
  let savedTimer = 0
  let dirty = false
  let touches = 0

  function savePainting() {
    if (!dirty) return
    clearTimeout(savedTimer)
    const visible = actions.slice(actions.lastIndexOf('clear') + 1)
    save(storageKey, JSON.stringify(visible))
    dirty = false
  }

  function update() {
    undo.disabled = actions.length === 0
    forward.disabled = redo.length === 0
    clear.disabled = undo.disabled || actions.at(-1) === 'clear'
    dirty = true
    clearTimeout(savedTimer)
    savedTimer = window.setTimeout(savePainting, 300)
  }

  function historyButton(label: string, glyph: 'undo' | 'redo' | 'clear', doAction: () => void) {
    const control = button(label, 'round edit', () => {
      if (active.size) return
      sound.effect('tap')
      doAction()
      render()
      update()
    })
    control.innerHTML = icon(glyph)
    history.append(control)
    return control
  }
  const undo = historyButton('Undo', 'undo', () => redo.push(actions.pop()!))
  const forward = historyButton('Redo', 'redo', () => actions.push(redo.pop()!))
  const clear = historyButton('Clear picture', 'clear', () => {
    actions.push('clear')
    redo.length = 0
  })

  function select(name: string) {
    selected = name
    for (const [key, tool] of brushes) tool.setAttribute('aria-pressed', String(name === key))
  }

  for (const [name, colour] of Object.entries(paints)) {
    const swatch = button(name, 'swatch', () => {
      select(name)
      sound.effect('bloop')
    })
    swatch.style.setProperty('--paint', colour)
    swatch.innerHTML = icon('tick')
    brushes.set(name, swatch)
    tools.append(swatch)
  }
  for (const name of stamps) {
    const swatch = button(name + ' stamp', 'stamp', () => {
      select(name)
      sound.effect('pop')
    })
    const sticker = image(name)
    sticker.addEventListener('load', render)
    stickers.set(name, sticker)
    swatch.append(sticker)
    brushes.set(name, swatch)
    tools.append(swatch)
  }
  select(selected)
  paper.append(canvas)
  scene.stage.append(paper, tools, history)

  // Store the paper aspect ratio with each stroke so rotating a phone keeps
  // circles round, and returning to the original orientation restores the fit.
  function draw(stroke: Stroke, lastOnly = false) {
    const { ratio, points, tool } = stroke
    const w = Math.min(width, height * ratio)
    const h = w / ratio
    const offsetX = (width - w) / 2
    const offsetY = (height - h) / 2
    const size = Math.min(w, h)
    const sticker = stickers.get(tool)
    if (sticker) {
      if (sticker.naturalWidth) {
        const [x, y] = points[0]
        const d = Math.min(size * .23, 125)
        ctx.drawImage(sticker, x * w + offsetX - d / 2, y * h + offsetY - d / 2, d, d)
      }
      return
    }
    ctx.strokeStyle = paints[tool as keyof typeof paints]
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(9, Math.min(size * .056, 34))
    ctx.beginPath()
    const start = lastOnly ? Math.max(0, points.length - 2) : 0
    const [x, y] = points[start]
    ctx.moveTo(x * w + offsetX, y * h + offsetY)
    if (points.length === 1) ctx.lineTo(x * w + offsetX + .01, y * h + offsetY)
    for (let i = start + 1; i < points.length; i++) {
      ctx.lineTo(points[i][0] * w + offsetX, points[i][1] * h + offsetY)
    }
    ctx.stroke()
  }

  function render() {
    ctx.clearRect(0, 0, width, height)
    for (let i = actions.lastIndexOf('clear') + 1; i < actions.length; i++) {
      draw(actions[i] as Stroke)
    }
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
    if (event.button !== 0 || !width) return
    canvas.setPointerCapture(event.pointerId)
    const stroke = { tool: selected, points: [point(event)], ratio: width / height }
    actions.push(stroke)
    active.set(event.pointerId, stroke)
    redo.length = 0
    dirty = true
    draw(stroke)
    sound.effect(stickers.has(selected) ? 'pop' : 'tap')
    if (++touches % 14 === 0) sound.say('picture')
  })
  canvas.addEventListener('pointermove', event => {
    const stroke = active.get(event.pointerId)
    if (!stroke || stickers.has(stroke.tool)) return
    const next = point(event)
    const last = stroke.points.at(-1)!
    if (Math.hypot((next[0] - last[0]) * width, (next[1] - last[1]) * height) < 1) return
    stroke.points.push(next)
    dirty = true
    draw(stroke, true)
  })
  canvas.addEventListener('lostpointercapture', event => {
    if (active.delete(event.pointerId)) update()
  })

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  update()
  if (!actions.length) scene.guide(() => touches === 0 ? paper : undefined)
  window.addEventListener('pagehide', savePainting, { signal: scene.abort.signal })
  scene.abort.signal.addEventListener('abort', () => {
    observer.disconnect()
    savePainting()
  })
}
