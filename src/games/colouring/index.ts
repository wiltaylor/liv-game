import { picturePicker, saveWarning } from '../../shared/picture-picker'
import './colouring.css'
import { sound } from '../../shared/audio'
import type { Scene } from '../../shared/scene'
import { read, save } from '../../shared/storage'
import { animate, burst, button, el, icon, pictureButton } from '../../shared/ui'
import { crayons, isColour, Page, pictures, type Colour } from './book'
import { areaAt, areas, display, downloadPicture, hintPoint, illustration } from './sheet'

export function colourIn(scene: Scene) {
  const last = read('colouring-page')
  const saved = read('colouring-crayon')
  const pages = pictures.map(picture => new Page(picture))
  let page = pages.find(item => item.picture.id === last) ?? pages[0]
  let lastCrayon: Colour = isColour(saved) ? saved : 'pink'
  let selected: Colour | undefined = lastCrayon
  let drawing: SVGSVGElement
  let parts: SVGGeometryElement[]

  const desk = el('div', 'colouring')
  const paper = el('div', 'colour-paper')
  const hint = el('span', 'colour-hint')
  const warning = saveWarning()
  const palette = el('div', 'crayons')
  palette.setAttribute('role', 'group')
  palette.setAttribute('aria-label', 'Choose a colour')
  const tools = el('div', 'colour-tools')
  const navigation = el('div', 'colour-nav')
  const previous = pictureButton('Previous picture', 'turn-page', () => step(-1))
  const next = pictureButton('Next picture', 'turn-page', () => step(1))
  previous.innerHTML = icon('previous')
  next.innerHTML = icon('next')
  const browse = button('Choose a picture', 'browse-colouring', () => openGallery())
  browse.setAttribute('aria-haspopup', 'dialog')
  browse.innerHTML = icon('gallery')
  const pageInfo = el('span', 'colour-page-info')
  pageInfo.setAttribute('aria-live', 'polite')
  const name = el('span', 'colour-name')
  const count = el('span', 'colour-count')
  pageInfo.append(name, count)
  browse.append(pageInfo)
  navigation.append(previous, browse, next)

  const eraser = pictureButton('Eraser', 'colour-eraser', () => choose(undefined))
  eraser.innerHTML = icon('eraser')
  const undo = pictureButton('Undo', '', () => edit(() => page.undo()))
  undo.innerHTML = icon('undo')
  const redo = pictureButton('Redo', '', () => edit(() => page.redo()))
  redo.innerHTML = icon('redo')
  const clear = button('Clear picture', 'colour-clear', () => edit(() => page.clear()))
  clear.innerHTML = icon('clear')
  tools.append(eraser, undo, redo, clear)

  for (const [colour, value] of Object.entries(crayons)) {
    if (!isColour(colour)) continue
    const crayon = pictureButton(colour, 'crayon', () => choose(colour))
    crayon.style.setProperty('--wax', value)
    crayon.dataset.colour = colour
    crayon.innerHTML = '<span class="wax">' + icon('tick') + '</span>'
    palette.append(crayon)
  }
  desk.append(navigation, paper, palette, tools)
  scene.stage.append(desk)

  function selectTool() {
    eraser.setAttribute('aria-pressed', String(!selected))
    for (const item of palette.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(selected === item.dataset.colour))
    }
  }

  function choose(colour?: Colour) {
    selected = colour
    if (colour) {
      lastCrayon = colour
      save('colouring-crayon', colour)
    }
    selectTool()
    sound.effect('bloop')
    scene.hint()
  }

  function refresh() {
    const filled = parts.filter(area => page.fills[area.dataset.area!]).length
    undo.disabled = !page.past.length
    redo.disabled = !page.future.length
    clear.disabled = filled === 0
    warning.hidden = !page.unsaved
    const complete = filled === parts.length
    browse.classList.toggle('coloured', complete)
    scene.guide(() => {
      if (chooser.open) return
      const area = parts.find(part => selected ? !page.fills[part.dataset.area!] : page.fills[part.dataset.area!])
      if (!area) return selected ? next : palette.querySelector('button')!
      const point = hintPoint(area)
      if (!point) return paper
      const box = paper.getBoundingClientRect()
      hint.style.left = (point.x - box.x) + 'px'
      hint.style.top = (point.y - box.y) + 'px'
      return hint
    }, 7200)
    return complete
  }

  function edit(action: () => void) {
    action()
    for (const part of parts) display(part, page)
    sound.effect('tap')
    refresh()
  }

  function fill(area: SVGGeometryElement, x: number, y: number) {
    const wasBlank = !page.fills[area.dataset.area!]
    page.paint(area.dataset.area!, selected)
    display(area, page)
    const box = paper.getBoundingClientRect()
    const splash = el('span', 'colour-splash')
    splash.style.left = (x - box.x) + 'px'
    splash.style.top = (y - box.y) + 'px'
    paper.append(splash)
    scene.later(480, () => splash.remove())
    if (refresh() && wasBlank) {
      sound.effect('ding')
      burst(paper, 'stars', 18)
    } else sound.effect(selected ? 'pop' : 'tap')
  }

  // Colour on contact. Lifting, sliding or resting a second finger cannot
  // turn the gesture into a stroke or replay it as another tap.
  paper.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    const area = areaAt(drawing, event.clientX, event.clientY)
    if (area) fill(area, event.clientX, event.clientY)
  })
  paper.addEventListener('touchstart', event => event.stopPropagation(), { passive: true })
  function activate(event: Event) {
    if (!(event.target instanceof SVGGeometryElement) || !event.target.dataset.area) return
    const box = event.target.getBoundingClientRect()
    fill(event.target, box.x + box.width / 2, box.y + box.height / 2)
  }
  paper.addEventListener('click', event => { if (event.detail === 0) activate(event) })
  paper.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) activate(event)
    }
  })

  function show(item: Page) {
    page = item
    drawing = illustration(page, true)
    parts = areas(drawing)
    paper.replaceChildren(drawing, hint, warning)
    name.textContent = page.picture.name
    count.textContent = (pages.indexOf(page) + 1) + ' / ' + pages.length
    browse.setAttribute('aria-description', name.textContent + ', ' + count.textContent)
    refresh()
  }
  function turn(item: Page) {
    // Leaving an eraser behind on a fresh page makes taps look broken.
    if (!selected) {
      selected = lastCrayon
      selectTool()
    }
    show(item)
    save('colouring-page', page.picture.id)
    sound.effect('tap')
    animate(paper, 'appear')
  }
  function step(delta: number) {
    turn(pages[(pages.indexOf(page) + delta + pages.length) % pages.length])
  }

  const { chooser, grid, showPicker } = picturePicker(scene, 'Download this picture', () => downloadPicture(page))

  function openGallery() {
    grid.replaceChildren()
    for (const item of pages) {
      const tile = button(item.picture.name, 'colour-thumbnail', () => {
        chooser.close()
        turn(item)
      })
      if (item === page) tile.setAttribute('aria-current', 'page')
      tile.append(illustration(item))
      grid.append(tile)
    }
    showPicker('Pick a picture', 'colouring-list', !clear.disabled)
  }

  window.addEventListener('keydown', event => {
    if (chooser.open || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }, { signal: scene.abort.signal })
  selectTool()
  show(page)
}
