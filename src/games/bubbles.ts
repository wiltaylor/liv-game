import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { animate, burst, button, el, image } from '../shared/ui'

export function playBubbles(scene: Scene) {
  const sky = el('div', 'bubble-sky')
  let total = 0
  const surprises = ['butterfly', 'bee', 'heart', 'star', 'duck', 'koala']
  scene.stage.append(sky)

  function makeBubble(index: number) {
    const slot = el('div', 'bubble-slot')
    const bubble = button('Pop bubble', 'soap')
    const face = image('bubble')
    bubble.style.setProperty('--start', -Math.random() * 8 + 's')
    bubble.style.setProperty('--speed', 4.5 + Math.random() * 4 + 's')
    bubble.append(face)
    slot.append(bubble)
    sky.append(slot)

    function reset(first = false) {
      const layout = ['smile', 'bubble', 'giggle', 'bubble', 'bubble', 'smile', 'bubble', 'giggle', 'bubble', 'bubble', 'smile', 'bubble']
      const name = first ? layout[index] : layout[Math.floor(Math.random() * layout.length)]
      const size = name === 'bubble' ? 52 + Math.random() * 36 : 78 + Math.random() * 20
      face.src = './art/' + name + '.webp'
      face.style.filter = 'hue-rotate(' + (name === 'bubble' ? Math.random() * 360 : Math.random() * 45 - 20) + 'deg)'
      bubble.style.setProperty('--size', String(size))
      const offset = () => (Math.random() - .5) * (96 - size) + '%'
      slot.style.translate = offset() + ' ' + offset()
      bubble.classList.remove('popped')
      animate(face, 'appear')
    }
    reset(true)
    function pop() {
      if (bubble.classList.contains('popped')) return
      total++
      sound.effect(total % 2 ? 'pop' : 'bloop', .88 + Math.random() * .42)
      burst(bubble)
      bubble.classList.add('popped')
      if (total % 4 === 0) {
        const friend = image(surprises[(total / 4 - 1) % surprises.length], 'surprise')
        slot.append(friend)
        scene.later(1050, () => friend.remove())
      }
      if (total % 12 === 0) sound.say(total % 24 ? 'great' : 'did-it')
      scene.later(total % 4 === 0 ? 970 : 480, () => reset())
      scene.hint()
    }
    // Pop on contact so a floating target never escapes a little finger.
    bubble.addEventListener('pointerdown', event => {
      if (event.button === 0) pop()
    })
    bubble.addEventListener('click', event => {
      if (event.detail === 0) pop()
    })
  }

  for (let i = 0; i < 12; i++) makeBubble(i)
  scene.guide(() => sky.querySelector('.soap:not(.popped)') ?? undefined)
}
