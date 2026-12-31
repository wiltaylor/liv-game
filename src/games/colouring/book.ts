import { read, save } from '../../shared/storage'
import { butterfly, bee, ladybird, daisy, snail, caterpillar } from './garden'
import { bear, bunny, cat, koala, parrot, puppy } from './friends'
import { balloon, car, digger, plane, rocket, train } from './travel'
import { boat, crab, fish, octopus, turtle, whale } from './ocean'
import { castle, cottage, dinosaur, moon, rainbow, unicorn } from './magic'
import { balloons, crown, cupcake, iceCream, kite, strawberry } from './party'

// A fixed order makes favourite pictures easy to find. Saves use the picture
// and area names, so adding a page doesn't shuffle anyone's work.
export const pictures = [
  butterfly, parrot, unicorn, rainbow, dinosaur, iceCream,
  ladybird, koala, rocket, turtle, castle, cat,
  fish, daisy, train, bee, cupcake, whale,
  balloon, moon, bunny, car, snail, puppy,
  octopus, strawberry, boat, plane, caterpillar, digger,
  cottage, kite, crab, crown, bear, balloons,
]

export const crayons = {
  red: '#fa5355', orange: '#ff922b', yellow: '#ffcf2c', green: '#40bf80', aqua: '#36cfd5', blue: '#3b9cf1',
  purple: '#9962df', pink: '#f565a9', peach: '#ffb388', brown: '#aa7048', grey: '#a8b0c4', black: '#454353',
}

export type Picture = typeof pictures[number]
export type Colour = keyof typeof crayons
type Fills = Record<string, Colour>

export function isColour(value: unknown): value is Colour {
  return typeof value === 'string' && Object.hasOwn(crayons, value)
}

function loadFills(picture: Picture): Fills {
  try {
    const data = JSON.parse(read('colouring-v1-' + picture.id) ?? '{}')
    const fills: Fills = {}
    for (const [name, colour] of Object.entries(data)) {
      if (isColour(colour)) fills[name] = colour
    }
    return fills
  } catch {
    return {}
  }
}

export class Page {
  fills: Fills
  unsaved = false
  readonly past: Fills[] = []
  readonly future: Fills[] = []

  constructor(readonly picture: Picture) {
    this.fills = loadFills(picture)
  }

  private set(fills: Fills) {
    this.fills = fills
    this.unsaved = !save('colouring-v1-' + this.picture.id, JSON.stringify(fills))
  }

  private change(next: Fills) {
    this.past.push(this.fills)
    if (this.past.length > 60) this.past.shift()
    this.future.length = 0
    this.set(next)
  }

  paint(area: string, colour?: Colour) {
    if (this.fills[area] === colour) return
    const next = { ...this.fills }
    if (colour) next[area] = colour
    else delete next[area]
    this.change(next)
  }

  clear() {
    this.change({})
  }

  undo() {
    const previous = this.past.pop()
    if (previous) {
      this.future.push(this.fills)
      this.set(previous)
    }
  }

  redo() {
    const next = this.future.pop()
    if (next) {
      this.past.push(this.fills)
      this.set(next)
    }
  }
}
