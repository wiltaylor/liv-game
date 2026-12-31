import { sound, type Animal } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { animate, burst, el, image, pictureButton } from '../shared/ui'

const animals: Record<Animal, string> = {
  cow: 'Moo!', pig: 'Oink!', sheep: 'Baa!', horse: 'Neigh!', duck: 'Quack!', hen: 'Cluck!',
}

export function visitFarm(scene: Scene) {
  const field = el('div', 'field')
  scene.stage.append(field)
  let active: HTMLElement | undefined
  let turn = 0

  for (const name of Object.keys(animals) as Animal[]) {
    const call = el('span', 'call', animals[name])
    const animal = pictureButton(name, 'animal')
    const friend = image(name)
    animal.append(friend, call)
    animal.addEventListener('click', () => {
      const current = ++turn
      active?.classList.remove('talking')
      active = animal
      sound.animal(name)
      animate(animal, 'talking')
      animate(friend, 'hop')
      burst(friend, 'hearts', 5)
      scene.later(1600, () => {
        if (current === turn) animal.classList.remove('talking')
      })
      scene.hint(8500)
    })
    field.append(animal)
  }
  scene.guide(() => field.children[turn % field.children.length] as HTMLElement)
}
