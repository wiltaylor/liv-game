import { read, save } from '../../shared/storage'

export const puzzles = [
  ['koala', 'Koala'], ['lion', 'Lion cub'], ['dinosaur', 'Dinosaur'], ['bunny', 'Bunny'],
  ['whale', 'Whale'], ['clownfish', 'Clownfish'], ['octopus', 'Octopus'], ['turtle', 'Sea turtle'],
  ['train', 'Train'], ['biplane', 'Flying pup'], ['tugboat', 'Tugboat'], ['car', 'Kitten’s car'],
  ['castle', 'Castle'], ['dragon', 'Dragon'], ['unicorn', 'Unicorn'], ['toadstool', 'Fairy house'],
  ['rocket', 'Rocket'], ['robot', 'Robot'], ['panda', 'Sleepy panda'], ['balloon', 'Balloon'],
  ['puppy', 'Beach pup'], ['duckling', 'Duckling'], ['penguin', 'Penguin'], ['squirrel', 'Squirrel'],
  ['parrot', 'Cheeky Parrot'], ['bee', 'Bumblebee'], ['frog', 'Frog prince'], ['butterfly', 'Butterfly'],
  ['calf', 'Little calf'], ['tractor', 'Tractor'], ['pony', 'Pony'], ['piglet', 'Piglet'],
  ['elephant', 'Elephant'], ['cake', 'Party cake'], ['raccoon', 'Picnic'], ['kangaroo', 'Kangaroos'],
]

export const sizes = [2, 3, 4]

// Keep a star even when a finished puzzle is taken apart to play again.
export function loadPuzzle(id: string, size: number) {
  const key = 'jigsaw-' + id + '-' + size
  const [award, ...pieces] = (read(key) ?? '').split(',')
  const placed = new Set(pieces.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < size ** 2))
  const finished = () => placed.size === size ** 2
  let starred = award === 'star' || finished()
  function store() {
    starred ||= finished()
    save(key, [starred ? 'star' : '', ...placed].join(','))
  }
  return { placed, finished, get starred() { return starred }, store }
}

// Traverse each cell clockwise. The symmetric curves in a cut read
// backwards on its neighbour, so a tab and its socket match exactly.
function edge(x: number, y: number, dx: number, dy: number, tab: number) {
  const point = (along: number, height = 0) =>
    (x + dx * along + dy * height * tab) + ' ' + (y + dy * along - dx * height * tab)
  if (!tab) return 'L' + point(100)
  return 'L' + point(35)
    + 'C' + [point(50), point(33, 9), point(38, 18)].join(' ')
    + 'C' + [point(42, 28), point(58, 28), point(62, 18)].join(' ')
    + 'C' + [point(67, 9), point(50), point(65)].join(' ')
    + 'L' + point(100)
}

export function pieceShape(i: number, size: number, src: string) {
  const col = i % size
  const row = Math.floor(i / size)
  const sign = (col + row) % 2 ? -1 : 1
  const top = row ? -sign : 0
  const right = col < size - 1 ? sign : 0
  const bottom = row < size - 1 ? -sign : 0
  const left = col ? sign : 0
  const cut = 'M0 0' + edge(0, 0, 1, 0, top) + edge(100, 0, 0, 1, right)
    + edge(100, 100, -1, 0, bottom) + edge(0, 100, 0, -1, left) + 'Z'
  const clip = 'jigsaw-cut-' + i
  const art = '<image href="' + src + '" x="' + -col * 100 + '" y="' + -row * 100
    + '" width="' + size * 100 + '" height="' + size * 100 + '" clip-path="url(#' + clip + ')"/>'
  const outline = '<path d="' + cut + '" stroke-linejoin="round"/>'
  const frame = (view: string, content: string) =>
    '<svg aria-hidden="true" viewBox="' + view + '">' + content + '</svg>'
  // Centre loose pieces by their outside edges, including protruding tabs.
  const x = -16 + 12 * (Number(right > 0) - Number(left > 0))
  const y = -16 + 12 * (Number(bottom > 0) - Number(top > 0))
  const span = (top + bottom === 2 || left + right === 2) ? 156 : 132
  const view = [x - (span - 132) / 2, y - (span - 132) / 2, span, span].join(' ')
  return {
    spot: frame('0 0 100 100', '<defs><clipPath id="' + clip + '"><path d="' + cut + '"/></clipPath></defs>' + art + outline),
    loose: frame(view, art + outline),
    moving: frame('0 0 100 100', art + outline),
  }
}
