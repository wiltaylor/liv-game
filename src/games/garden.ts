import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { animate, burst, el, icon, image, pictureButton, shuffle } from '../shared/ui'
import { read, save } from '../shared/storage'

const flowers = ['sunflower', 'tulip', 'daisy', 'violet']

export function plantGarden(scene: Scene) {
  const saved = (read('plants') ?? '').split(',')
  const stages = [0, 1, 2].map(i => /^[0-4]$/.test(saved[i]) ? Number(saved[i]) : 0)
  let colours = flowers.slice(0, 3)
  if (saved.length === 6 && saved.slice(3).every(name => flowers.includes(name))) {
    colours = saved.slice(3)
  }
  const bed = el('div', 'bed')
  const again = pictureButton('Again', 'replant', () => {
    if (!allGrown()) return
    stages.fill(0)
    colours = shuffle(flowers).slice(0, 3)
    pots.forEach((_, i) => draw(i))
    sound.effect('bloop')
    update()
    scene.explain()
  })
  again.setAttribute('aria-description', 'Grow a new garden')
  again.innerHTML = icon('again') + '<span>Again</span>'
  const pots = stages.map(() => pictureButton('', 'plant'))
  bed.append(...pots)
  scene.stage.append(bed, again)
  const allGrown = () => stages.every(stage => stage === 4)

  function update(justWatered = false) {
    again.hidden = !allGrown()
    bed.classList.toggle('blooming', allGrown())
    if (justWatered && allGrown()) {
      // Let the last flower open before accepting another tap in the middle.
      again.disabled = true
      scene.later(520, () => { again.disabled = false })
    }
    scene.guide(() => allGrown() ? again : pots[stages.indexOf(Math.min(...stages))], 6200)
    save('plants', [...stages, ...colours].join(','))
  }

  function draw(index: number) {
    const stage = stages[index]
    const pot = pots[index]
    const flower = colours[index]
    const action = ['Plant a seed', 'Water the seed', 'Water the sprout', 'Water the bud', 'Visit the ' + flower][stage]
    pot.setAttribute('aria-label', action + ' ' + (index + 1))
    pot.dataset.stage = String(stage)
    pot.replaceChildren(image('pot', 'pot'))
    if (stage > 0) {
      const name = ['','seed','shoot','bud',flower][stage]
      const plant = image(name, 'growth')
      pot.append(plant)
      animate(plant, 'grow')
    }
    if (stage < 4) {
      pot.append(image(stage === 0 ? 'seed' : 'can', 'tool'))
    } else {
      pot.append(image(index % 2 ? 'bee' : 'butterfly', 'visitor'))
    }
  }

  pots.forEach((pot, index) => {
    draw(index)
    pot.addEventListener('click', () => {
      if (stages[index] === 4) {
        animate(pot.querySelector('.growth')!, 'hop')
        burst(pot.querySelector('.growth')!, 'hearts', 6)
        sound.effect('ding', 0.9 + index * .13)
        scene.hint()
        return
      }

      sound.effect(stages[index] === 0 ? 'tap' : 'water')
      const stage = ++stages[index]
      draw(index)
      if (stage > 1) {
        const rain = el('span', 'rain')
        for (let i = 0; i < 7; i++) {
          const drop = el('i', '')
          drop.style.setProperty('--i', String(i))
          rain.append(drop)
        }
        pot.append(rain)
        scene.later(960, () => rain.remove())
      }
      if (stage === 4) {
        burst(pot.querySelector('.growth')!)
        sound.effect('ding')
      }
      update(true)
    })
  })

  update()
}
