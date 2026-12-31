import type { Scene } from '../shared/scene'
import { el, image } from '../shared/ui'
import type { Place } from './town'

type Point = { x: number, y: number }
type Cargo = { item: string, to: Place }
type Visit = { plot: number, place: Place, item: string, delivery: boolean, time: number }

// Each stop has something to collect, with a preferred destination if built.
const errands: Record<Place, [string, ...Place[]]> = {
  farm: ['apples', 'shop', 'bakery', 'house'],
  shop: ['strawberry', 'house', 'school'],
  bakery: ['bread', 'house', 'shop'],
  house: ['letter', 'school', 'fire-station', 'farm'],
  school: ['books', 'house'],
  'ice-cream-shop': ['ice-cream', 'playground', 'house'],
  'fire-station': ['helmet', 'school', 'house'],
  playground: ['beach-ball', 'house', 'school'],
  trees: ['apple'],
}

// The same coordinates draw the road, space the plots and guide the cars.
// Transpose the whole plan on narrow devices, keeping all eight addresses.
function street(width: number, height: number) {
  const tall = height > width
  const length = Math.max(width, height)
  const across = Math.min(width, height)
  const unit = Math.min(length / 4.6, across / 2.78)
  const near = .39 * unit
  const far = across - near
  const middle = across / 2
  const end = length - near
  const block = (end - near) / 4
  const start = near + block / 2
  const finish = end - block / 2
  const point = (x: number, y: number): Point => tall ? { x: y, y: x } : { x, y }
  const xy = (x: number, y: number) => tall ? y + ',' + x : x + ',' + y
  const drive = 'M' + xy(start, near) + 'L' + xy(finish, near)
    + 'Q' + xy(end, near) + ' ' + xy(end, middle) + 'T' + xy(finish, far)
    + 'L' + xy(start, far) + 'Q' + xy(near, far) + ' ' + xy(near, middle) + 'T' + xy(start, near)
    + 'Z M' + xy(near, middle) + 'L' + xy(end, middle)
  const address = (i: number) => point(start + (i % 4) * block, middle + (i < 4 ? -.5 : .5) * (middle - near))

  // Stops 0–3 and 5–8 are the two sides of the loop. The other driver
  // runs a shuttle along the high street, between the two rows of shops.
  function driveTo(stop: number, shuttle: boolean) {
    const t = stop % (shuttle ? 6 : 10)
    if (shuttle) return point(start + (t < 3 ? t : 6 - t) * block, middle)
    if (t <= 3) return point(start + t * block, near)
    if (t >= 5 && t <= 8) return point(finish - (t - 5) * block, far)
    const right = t < 5
    const offset = t - (right ? 4 : 9)
    const bend = Math.sign(offset) * (1 - (1 - Math.abs(offset)) ** 2)
    const x = end - block * .5 * offset ** 2
    const y = middle + (middle - near) * bend
    return right ? point(x, y) : point(length - x, across - y)
  }
  return { unit, drive, address, driveTo, tall, block, row: middle - near }
}

function driver(name: string, position: number, shuttle = false) {
  const node = el('div', 'driver')
  node.dataset.driver = name
  const car = el('div', 'car')
  const walker = image('town-' + name + '-walk', 'walker')
  const parcel = el('span', 'parcel')
  const item = image('heart')
  parcel.append(item)
  node.append(car, walker, parcel)
  for (const direction of ['right', 'down', 'up']) {
    const view = name + '-' + direction
    car.append(image('town-' + view, direction), image('town-parked-' + view, 'parked ' + direction))
  }
  return {
    node, car, walker, parcel, item, position, shuttle,
    visit: undefined as Visit | undefined, cargo: undefined as Cargo | undefined,
  }
}

type Driver = ReturnType<typeof driver>

export function runTraffic(scene: Scene, board: HTMLElement, plots: HTMLElement[], places: Place[]) {
  const road = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  road.classList.add('roads')
  road.setAttribute('aria-hidden', 'true')
  board.prepend(road)
  const drivers = [driver('bunny', 9.26), driver('koala', 5.3), driver('fox', 3.16, true)]
  for (const { node } of drivers) {
    node.setAttribute('aria-hidden', 'true')
    board.append(node)
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let map: ReturnType<typeof street>
  let previous = 0
  let frame = 0

  function resize() {
    map = street(board.clientWidth, board.clientHeight)
    const { drive, unit, tall, block, row, address } = map
    board.style.setProperty('--unit', unit + 'px')
    board.style.setProperty('--plot-w', (tall ? row * .81 : block * .9) + 'px')
    board.style.setProperty('--plot-h', (tall ? block * .9 : row * .81) + 'px')
    road.innerHTML = '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'
      + '<path d="' + drive + '" stroke="#6f903f" opacity=".35" stroke-width="' + unit * .405 + '"/>'
      + '<path d="' + drive + '" stroke="#fff0bf" stroke-width="' + unit * .377 + '"/>'
      + '<path d="' + drive + '" stroke="#b27954" stroke-width="' + unit * .326 + '"/>'
      + '<path d="' + drive + '" stroke="#d49b69" stroke-width="' + unit * .299 + '"/>'
      + '<path d="' + drive + '" stroke="#fff4ca" stroke-width="' + unit * .025
      + '" stroke-dasharray="' + unit * .125 + ' ' + unit * .105 + '"/></g>'
    plots.forEach((plot, i) => {
      const { x, y } = address(i)
      plot.style.left = x + 'px'
      plot.style.top = y + 'px'
    })
    drivers.forEach(display)
  }

  function arrive(person: Driver, stop: number) {
    const column = stop <= 3 ? stop : 6 - stop
    const candidates = person.shuttle ? [column, column + 4] : [stop <= 3 ? stop : 12 - stop]
    const plot = candidates.find(i => {
      if (i < 0 || i >= 8 || places[i] === 'trees') return false
      if (person.cargo && places.includes(person.cargo.to) && places[i] !== person.cargo.to) return false
      return !drivers.some(other => other.visit?.plot === i)
    })
    if (plot === undefined) return
    const place = places[plot]
    const [item, ...destinations] = errands[place]
    const to = destinations.find(candidate => places.includes(candidate))
    const delivery = person.cargo?.to === place
    person.visit = { plot, place, item: delivery ? person.cargo!.item : item, delivery, time: 0 }
    person.cargo = !delivery && to ? { item, to } : undefined
    person.node.dataset.visit = place
  }

  function advance(person: Driver, seconds: number) {
    if (person.visit) {
      person.visit.time += seconds
      if (person.visit.time < 2.4 && places[person.visit.plot] === person.visit.place) return
      if (places[person.visit.plot] !== person.visit.place) person.cargo = undefined
      person.visit = undefined
      delete person.node.dataset.visit
    }
    if (!person.shuttle) {
      const other = drivers[person === drivers[0] ? 1 : 0]
      if ((other.position - person.position + 10) % 10 < .93) return
    }
    const period = person.shuttle ? 6 : 10
    const next = person.position + seconds * (person.shuttle ? .49 : .61)
    if (Math.floor(next) === Math.floor(person.position)) {
      person.position = next
      return
    }
    const stop = Math.floor(next) % period
    person.position = stop
    if (person.shuttle || (stop !== 4 && stop !== 9)) arrive(person, stop)
  }

  function display(person: Driver) {
    const { node, car, walker, item, parcel, position, shuttle, visit } = person
    const { unit, driveTo } = map
    const p = driveTo(position, shuttle)
    const q = driveTo(position + .01, shuttle)
    const dx = q.x - p.x
    const dy = q.y - p.y
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')
    if (car.dataset.direction !== direction) car.dataset.direction = direction
    node.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'
    let cargo = person.cargo?.item
    let x = 0
    let y = 0
    if (visit) {
      const site = map.address(visit.plot)
      const f = Math.min(1, visit.time * 1.28, (2.4 - visit.time) * 1.28)
      const walk = reduced.matches ? 1 : f
      x = (site.x - p.x - .21 * unit) * walk
      y = (site.y - p.y + .23 * unit) * walk
      // From the road behind a building, walk around its side to the door.
      if (!map.tall && site.y > p.y) x -= .42 * unit * Math.sin(walk * Math.PI)
      if (!reduced.matches) y -= Math.abs(Math.sin(walk * 3 * Math.PI)) * .06 * unit
      walker.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      cargo = visit.delivery ? (visit.time > 1.05 ? 'heart' : visit.item)
        : (visit.time > .55 ? visit.item : undefined)
    }
    parcel.hidden = !cargo
    if (cargo) {
      if (item.dataset.item !== cargo) {
        item.dataset.item = cargo
        item.src = './art/' + cargo + '.webp'
      }
      parcel.style.transform = 'translate(' + (x + unit * .21) + 'px,' + (y - unit * .28) + 'px)'
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const elapsed = now - previous
    if (document.hidden || elapsed < (reduced.matches ? 900 : 30)) return
    previous = now
    for (const person of drivers) {
      advance(person, Math.min(elapsed / 1000, reduced.matches ? 1 : .1))
      display(person)
    }
  }

  resize()
  window.addEventListener('resize', resize, { signal: scene.abort.signal })
  frame = requestAnimationFrame(tick)
  scene.abort.signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
  })
}
