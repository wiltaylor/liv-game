import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { burst, el, image, pictureButton, shuffle } from '../shared/ui'

// Anchors on the 1536 × 1024 paintings, at the feet or the edge of a ledge.
type Perch = [x: number, y: number, width: number, pose?: 'peek']
const places: { art: string, label: string, perches: Perch[] }[] = [
  {
    art: 'rainforest', label: 'Rainforest',
    perches: [[676, 880, 181], [532, 397, 149], [1361, 343, 114, 'peek'], [823, 629, 127]],
  },
  {
    art: 'beach', label: 'Beach',
    perches: [[455, 447, 132, 'peek'], [1180, 633, 161], [571, 799, 132, 'peek'], [950, 687, 142, 'peek']],
  },
  {
    art: 'train', label: 'Train station',
    perches: [[222, 669, 157], [934, 503, 103, 'peek'], [1172, 514, 105, 'peek'], [1283, 782, 154]],
  },
  {
    art: 'orchard', label: 'Apple orchard',
    perches: [[484, 813, 181], [1182, 644, 157], [354, 499, 124, 'peek'], [760, 577, 120, 'peek']],
  },
  {
    art: 'snow', label: 'Snowy village',
    perches: [[1265, 802, 165], [666, 510, 125], [621, 879, 152, 'peek'], [1001, 582, 124, 'peek']],
  },
  {
    art: 'forest', label: 'Firefly forest',
    perches: [[1171, 804, 177], [409, 592, 129, 'peek'], [1052, 573, 127], [276, 567, 113]],
  },
]

export function cheekyParrot(scene: Scene) {
  const stage = scene.stage
  const bird = pictureButton('Find the parrot', 'parrot', found)
  const body = el('span', 'parrot-body')
  const wings = el('span', 'wingbeat')
  wings.append(image('parrot-flight'))
  body.append(image('parrot-perch', 'perched'), image('parrot-peek', 'peeking-out'),
    image('parrot-laugh', 'laughing'), wings)
  bird.append(body)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lastVisit = new Map<string, Perch>()
  let previous: Perch | undefined
  let index = 0
  let background = image('parrot-' + places[index].art, 'scenery')
  let next: HTMLImageElement
  let busy = false
  let misses = 0
  stage.append(background, bird)

  function showPlace() {
    const place = places[index]
    // Start out in plain view by the frog. Change both the scene and the
    // position on screen, even after a full trip around the six paintings.
    const last = previous
    const options = shuffle(place.perches.filter(p => p !== lastVisit.get(place.art)))
    const spot = last
      ? options.find(([x, y]) => Math.hypot((x - last[0]) / 1536, (y - last[1]) / 1024) > .28) ?? options[0]
      : place.perches[0]
    lastVisit.set(place.art, spot)
    previous = spot
    const [x, y, width, pose] = spot
    stage.dataset.place = place.art
    stage.setAttribute('aria-label', 'Cheeky Parrot · ' + place.label)
    // Matching object-position to the anchor keeps the parrot on its perch
    // when the full-bleed painting is cropped by a tall or wide screen.
    const left = x / 1536 * 100
    const top = y / 1024 * 100
    background.style.objectPosition = left + '% ' + top + '%'
    bird.style.setProperty('--perch-x', left + 'cqw')
    bird.style.setProperty('--perch-y', top + 'cqh')
    bird.style.setProperty('--bird-width', String(width / 1536))
    bird.classList.toggle('peek', pose === 'peek')
    bird.classList.toggle('faces-left', x > 768)
    bird.removeAttribute('aria-disabled')
    bird.removeAttribute('data-flight')
    busy = false
    misses = 0
    scene.guide(() => busy ? undefined : bird, 8500)

    // Only keep the current and upcoming paintings decoded on small devices.
    next = image('parrot-' + places[(index + 1) % places.length].art, 'scenery')
  }

  async function advance() {
    try {
      await next.decode()
    } catch {
      // On a patchy connection, hide in the same picture and retry next turn.
      if (!scene.abort.signal.aborted) showPlace()
      return
    }
    if (scene.abort.signal.aborted) return
    const old = background
    old.classList.add('departing')
    scene.later(reduced.matches ? 0 : 260, () => old.remove())
    index = (index + 1) % places.length
    background = next
    stage.prepend(background)
    showPlace()
  }

  function found() {
    if (busy) return
    busy = true
    scene.clearHint()
    bird.setAttribute('aria-disabled', 'true')
    bird.dataset.flight = 'laugh'
    burst(bird)
    sound.effect('chirp', .95 + Math.random() * .13)
    if (!reduced.matches) scene.later(230, () => { bird.dataset.flight = 'away' })
    scene.later(reduced.matches ? 460 : 1430, advance)
  }

  stage.addEventListener('click', event => {
    if (busy || bird.contains(event.target as Node)) return
    const ring = el('i', 'search-ring')
    ring.style.left = event.clientX + 'px'
    ring.style.top = event.clientY + 'px'
    stage.append(ring)
    scene.later(420, () => ring.remove())
    if (++misses >= 3) scene.hint(100)
  })
  showPlace()
}
