import './town.css'
import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { read, save } from '../shared/storage'
import { animate, burst, button, el, icon, image, pictureButton } from '../shared/ui'
import { runTraffic } from './traffic'

const buildings = {
  house: 'House', shop: 'Fruit shop', farm: 'Farm', bakery: 'Bakery',
  school: 'School', 'fire-station': 'Fire station', 'ice-cream-shop': 'Ice cream shop',
  playground: 'Playground', trees: 'Trees',
}
export type Place = keyof typeof buildings
const storageKey = 'town-v1'

function loadTown(): Place[] {
  const saved = read(storageKey)?.split(',')
  if (saved?.length === 8 && saved.every(id => Object.hasOwn(buildings, id))) return saved as Place[]
  return ['house', 'trees', 'trees', 'trees', 'trees', 'trees', 'farm', 'trees']
}

export function buildTown(scene: Scene) {
  const town = el('div', 'town')
  const board = el('div', 'town-board')
  const tray = el('div', 'buildings')
  tray.setAttribute('role', 'group')
  tray.setAttribute('aria-label', 'Choose a building')
  const places = loadTown()
  const changes: { index: number, before: Place }[] = []
  const choices = new Map<Place, HTMLButtonElement>()
  let selected: Place = 'shop'
  let drag: { id: number, x: number, y: number, kind: Place } | undefined
  let hover: HTMLButtonElement | undefined
  const ghost = image('town-house', 'drag-building')
  ghost.hidden = true

  const plots = places.map((_, index) => {
    const plot = pictureButton('', 'plot', () => put(index, selected))
    plot.dataset.plot = String(index)
    board.append(plot)
    return plot
  })
  const undo = button('Undo building', 'undo-building', () => {
    const last = changes.pop()
    if (!last) return
    put(last.index, last.before, true)
  })
  undo.innerHTML = icon('undo')
  undo.disabled = true

  function showPlot(index: number) {
    const place = places[index]
    const plot = plots[index]
    const empty = place === 'trees'
    plot.setAttribute('aria-label', (empty ? 'Open plot' : buildings[place]) + ' ' + (index + 1))
    plot.dataset.place = place
    const art = image('town-' + place, 'building')
    plot.replaceChildren(art)
    if (empty) plot.append(el('span', 'build-here'))
  }

  function put(index: number, kind: Place, restoring = false) {
    const plot = plots[index]
    const before = places[index]
    if (before !== kind) {
      if (!restoring) {
        changes.push({ index, before })
        if (changes.length > 50) changes.shift()
      }
      places[index] = kind
      undo.disabled = !changes.length
      showPlot(index)
      save(storageKey, places.join(','))
      sound.effect(restoring ? 'tap' : 'ding', .91 + Math.random() * .2)
      burst(plot, 'stars', 7)
    } else {
      sound.effect('bloop')
      burst(plot, 'hearts', 5)
    }
    animate(plot.firstElementChild as HTMLElement, 'settle-in')
    scene.guide(() => choices.get('house'), 10000)
  }

  function choose(kind: Place) {
    selected = kind
    choices.forEach((control, id) => control.setAttribute('aria-pressed', String(id === kind)))
    scene.guide(() => plots[places.indexOf('trees')] ?? plots.find((_, i) => places[i] !== kind), 4800)
  }

  for (const kind of Object.keys(buildings) as Place[]) {
    const card = pictureButton(buildings[kind], 'town-piece', () => {
      sound.effect('pop')
      choose(kind)
    })
    card.dataset.kind = kind
    card.append(image('town-' + kind))
    choices.set(kind, card)
    tray.append(card)

    // A short tap selects a piece. A long movement from the same button can
    // also carry it straight to a building site without needing another tap.
    card.addEventListener('pointerdown', event => {
      if (event.button !== 0 || drag) return
      card.setPointerCapture(event.pointerId)
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, kind }
    })
  }

  function atPoint(x: number, y: number) {
    return document.elementFromPoint(x, y)?.closest<HTMLButtonElement>('.plot') ?? undefined
  }
  function drop() {
    drag = undefined
    hover?.classList.remove('drop-here')
    hover = undefined
    ghost.hidden = true
  }
  tray.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return
    const { clientX: x, clientY: y } = event
    if (ghost.hidden) {
      if (Math.hypot(x - drag.x, y - drag.y) < 12) return
      choose(drag.kind)
      ghost.src = './art/town-' + drag.kind + '.webp'
      ghost.hidden = false
    }
    ghost.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    hover?.classList.remove('drop-here')
    hover = atPoint(x, y)
    hover?.classList.add('drop-here')
  })
  tray.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return
    const target = atPoint(event.clientX, event.clientY)
    if (target && !ghost.hidden) put(Number(target.dataset.plot), drag.kind)
    drop()
  })
  tray.addEventListener('lostpointercapture', event => { if (event.pointerId === drag?.id) drop() })

  tray.append(undo)
  town.append(board, tray)
  scene.stage.append(town, ghost)
  plots.forEach((_, i) => showPlot(i))
  choose(selected)
  runTraffic(scene, board, plots, places)
}
