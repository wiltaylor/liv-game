import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { animate, burst, button, el, image, shuffle } from '../shared/ui'

const foods = ['carrot', 'apple', 'lettuce', 'pear', 'strawberry', 'grapes'] as const
const shapes = ['star', 'triangle', 'square', 'circle', 'heart', 'diamond'] as const
type Item = typeof foods[number] | typeof shapes[number]

export function feedBunny(scene: Scene) {
  match(scene, 'food')
}

export function matchShapes(scene: Scene) {
  match(scene, 'shape')
}

function match(scene: Scene, kind: 'food' | 'shape') {
  const feeding = kind === 'food'
  const items: readonly Item[] = feeding ? foods : shapes
  const target = button('', 'target')
  const bunny = image('ask', 'rabbit')
  const request = el('span', 'request')
  const answers = el('div', 'answers')
  if (feeding) target.append(bunny)
  target.append(request)
  scene.stage.append(target, answers)
  const options = Array.from({ length: 3 }, () => button('', 'answer'))
  answers.append(...options)

  let remaining = [items[0], ...shuffle(items.slice(1))]
  let wanted: Item
  let busy = false
  let wins = 0
  function round() {
    if (!remaining.length) {
      remaining = shuffle(items)
      if (remaining[0] === wanted) remaining.push(remaining.shift()!)
    }
    wanted = remaining.shift()!
    busy = false
    bunny.src = './art/ask.webp'
    target.classList.remove('happy')
    request.replaceChildren(image(wanted))
    target.setAttribute('aria-label', (feeding ? 'Bunny wants ' : 'Match the ') + wanted + '. Show a hint')
    const others = shuffle(items.filter(item => item !== wanted)).slice(0, 2)
    const selection = shuffle([wanted, ...others])
    for (const [i, option] of options.entries()) {
      const name = selection[i]
      option.dataset.item = name
      option.setAttribute('aria-label', name)
      option.replaceChildren(image(name))
      option.classList.remove('chosen')
      animate(option.firstElementChild as HTMLElement, 'appear')
    }
    scene.guide(() => options.find(option => option.dataset.item === wanted))
  }

  function help() {
    if (busy) return
    scene.explain(wanted)
    animate(request, 'nudge')
  }
  target.addEventListener('click', help)

  function choose(option: HTMLButtonElement) {
    if (busy) return
    if (option.dataset.item !== wanted) {
      sound.effect('tap')
      animate(option, 'nudge')
      help()
      return
    }
    busy = true
    scene.clearHint()
    wins++
    const from = option.getBoundingClientRect()
    const box = (feeding ? bunny : request).getBoundingClientRect()
    const floating = image(wanted, 'flying')
    const size = from.width * .78
    const endSize = feeding ? box.width * .36 : box.width * .86
    const x = box.left + box.width / 2 - size / 2
    const y = box.top + box.height * (feeding ? .57 : .5) - size / 2
    floating.style.width = size + 'px'
    scene.stage.append(floating)
    option.classList.add('chosen')
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 380
    floating.animate([
      { transform: 'translate(' + (from.left + (from.width - size) / 2) + 'px,' + (from.top + (from.height - size) / 2) + 'px)' },
      { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + endSize / size + ')' },
    ], { duration, fill: 'forwards', easing: 'ease-in-out' })

    scene.later(duration, () => {
      floating.remove()
      target.classList.add('happy')
      if (feeding) {
        sound.effect('crunch')
        bunny.src = './art/chew.webp'
        scene.later(750, () => {
          bunny.src = './art/yay.webp'
          burst(bunny, 'hearts')
          animate(bunny, 'hop')
          if (wins % 2 === 1) sound.say(wins % 4 === 1 ? 'yum' : 'great')
        })
      } else {
        burst(request)
        sound.effect('ding')
        animate(request, 'hop')
        if (wins % 2 === 1) sound.say(wins % 4 === 1 ? 'found' : 'great')
      }
      scene.later(feeding ? 2020 : 1390, round)
    })
  }

  for (const option of options) {
    option.addEventListener('click', () => choose(option))
    // A toddler may slide a finger towards the picture instead of lifting it.
    option.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) option.setPointerCapture(event.pointerId)
    })
  }
  round()
}
