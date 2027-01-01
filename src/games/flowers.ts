import './flowers.css'
import type { Scene } from '../shared/scene'
import { el, image, pictureButton } from '../shared/ui'
import { fireworkShow } from './fireworks/show'
import { drawShell, shell } from './fireworks/sky'

const flowers = [
  { name: 'Pink', colour: '#ff318c', petals: 8 },
  { name: 'Gold', colour: '#ffb21e', petals: 12 },
  { name: 'Blue', colour: '#16dfff', petals: 10 },
  { name: 'Purple', colour: '#ae54ff', petals: 5 },
  { name: 'Orange', colour: '#ff6e18', petals: 6 },
  { name: 'Red', colour: '#ff243e', petals: 9 },
]

export function popFlowers(scene: Scene) {
  const { stage } = scene
  const bed = el('div', 'flower-bed')
  const status = el('span', 'firework-status')
  status.setAttribute('role', 'status')
  const picked = new Set<HTMLButtonElement>()
  let count = 0

  const plants = flowers.map((flower, i) => {
    const head = image('bloom-' + flower.name.toLowerCase(), 'flower-head')
    const plant = pictureButton(flower.name + ' flower', 'flower-plant', () => {
      if (plant.getAttribute('aria-disabled') === 'true') return
      const { width, height } = stage.getBoundingClientRect()
      const box = head.getBoundingClientRect()
      const fromX = (box.x + box.width / 2) / width
      const fromY = (box.y + box.height / 2) / height
      // Keep the full burst between the heading and the meadow. Use the
      // resting diameter even if a child taps while the flower is regrowing.
      const unit = Math.min(width, height)
      const diameter = head.clientWidth / unit
      const top = scene.helper.getBoundingClientRect().bottom
      const bottom = bed.getBoundingClientRect().top
      const radius = Math.min(unit * .32, (bottom - top) * .46) * (.85 + Math.random() * .15)
      const margin = radius / width
      const target = .5 + (fromX - .5) * .66 + (Math.random() - .5) * .13
      const x = Math.max(margin, Math.min(1 - margin, target))
      const y = (top + radius + (bottom - top - 2 * radius) * Math.random()) / height
      const flight = 560 + Math.random() * 100

      launch(shell('Flower', fromX, fromY, x, y, radius / unit, flight, { ...flower, sprite: { head, diameter } }))
      plant.setAttribute('aria-disabled', 'true')
      scene.later(flight + 180, () => plant.setAttribute('aria-disabled', 'false'))
      scene.hint()
      picked.add(plant)
      plant.setAttribute('aria-description', 'Star collected')
      status.textContent = flower.name + ' flower firework ' + ++count
      if (picked.size === flowers.length) {
        status.textContent += '. Rainbow finale!'
        picked.clear()
        plants.forEach(item => item.removeAttribute('aria-description'))
        // A short cascade after the last blossom, even if the child takes
        // a long break between picking different colours.
        scene.later(flight + 360, () => launch(shell('Rainbow', .5, .7, .24, .39, .21, 0)))
        scene.later(flight + 590, () => launch(shell('Rainbow', .5, .7, .76, .39, .21, 0)))
        scene.later(flight + 880, () => launch(shell('Rainbow', .5, .7, .5, .32, .26, 0)))
      }
    })
    plant.style.setProperty('--delay', i * -.85 + 's')
    plant.style.setProperty('--glow', flower.colour)
    plant.append(image('bud', 'flower-stem'), head, image('star', 'flower-star'))
    bed.append(plant)
    return plant
  })
  stage.append(bed, status)

  const greeting = [2, 0, 4].map(index => shell('Flower', 0, 0, .5, .35, .2, 0, flowers[index]))
  const launch = fireworkShow(scene, stage, (ctx, width, height) => {
    const tall = width < height * .62
    greeting.forEach((shot, i) => {
      const centre = i === 1
      shot.x = .5 + (i - 1) * (width > height ? .26 : .31)
      shot.y = tall ? (centre ? .24 : .44) : (centre ? .35 : .405)
      shot.radius = centre ? (tall ? .27 : .21) : .16
      drawShell(ctx, shot, width, height, 740, true)
    })
  })
  scene.guide(() => plants.find(plant => !picked.has(plant) && plant.getAttribute('aria-disabled') !== 'true'), 4100)
}
