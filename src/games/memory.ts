import './memory.css'
import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { read, save } from '../shared/storage'
import { animate, burst, button, el, icon, image, pictureButton, shuffle } from '../shared/ui'

const pictures = [
  'fox', 'cow', 'pig', 'sheep', 'duck', 'whale', 'penguin', 'clownfish', 'turtle', 'bee',
  'dinosaur', 'unicorn', 'butterfly', 'hen', 'rocket', 'train', 'yellow-car', 'beach-ball',
  'apple', 'ice-cream', 'carrot', 'grapes', 'strawberry', 'rainbow', 'moon', 'sun',
  'castle', 'present', 'heart', 'letter',
]
const levels = [2, 4, 6]
const key = (pairs: number) => 'memory-v1-' + pairs

function deal(pairs: number, previous: string[] = []) {
  const faces = shuffle(pictures.filter(face => !previous.includes(face))).slice(0, pairs)
  return { cards: shuffle([...faces, ...faces]), matched: new Set<string>() }
}

// Keep each board in its original order. Only completed matches stay face up
// when the child returns to the game or changes the number of pairs.
function resume(pairs: number) {
  const [order, matches = ''] = (read(key(pairs)) ?? '').split('|')
  const cards = order.split(',')
  const faces = new Set(cards)
  if (faces.size !== pairs || cards.length !== pairs * 2 ||
      cards.some(face => !pictures.includes(face) || cards.indexOf(face) === cards.lastIndexOf(face))) {
    return deal(pairs)
  }
  return { cards, matched: new Set(matches.split(',').filter(face => faces.has(face))) }
}

export function playMemory(scene: Scene) {
  let pairs = levels.find(n => n === Number(read('memory-pairs'))) ?? levels[0]
  let round = resume(pairs)
  let first: number | undefined
  let comparing = false
  const game = el('div', 'memory')
  const board = el('div', 'memory-board')
  board.setAttribute('role', 'group')
  board.setAttribute('aria-label', 'Find the pairs')
  const score = el('div', 'memory-score')
  score.setAttribute('role', 'status')
  const stars = el('span', 'memory-stars')
  stars.setAttribute('aria-hidden', 'true')
  const tally = el('strong', '')
  score.append(tally, stars)
  const controls = el('div', 'memory-controls')
  const sizes = el('div', 'memory-sizes')
  sizes.setAttribute('role', 'group')
  sizes.setAttribute('aria-label', 'Number of pairs')
  const options = levels.map(n => {
    const item = button(n + ' pairs', '', () => {
      if (pairs === n) return
      pairs = n
      save('memory-pairs', String(n))
      start(resume(n))
      sound.effect('bloop')
    })
    item.append(el('span', 'mini-cards'), String(n))
    sizes.append(item)
    return item
  })
  const again = button('New cards', 'memory-again', () => {
    const moveFocus = document.activeElement === again
    start(deal(pairs, round.cards))
    sound.effect('bloop')
    if (moveFocus) tiles[0].focus()
  })
  again.innerHTML = icon('again') + '<span></span>'
  controls.append(sizes, again)
  game.append(score, board, controls)
  scene.stage.append(game)
  let tiles: HTMLButtonElement[] = []

  function remember() {
    save(key(pairs), round.cards.join(',') + '|' + [...round.matched].join(','))
  }

  function guide() {
    if (comparing) return
    if (round.matched.size === pairs) return again
    if (first === undefined) return tiles.find(tile => !tile.disabled)
    const face = round.cards[first]
    return tiles.find((_, index) => index !== first && round.cards[index] === face)
  }

  function updateScore() {
    const count = round.matched.size
    const complete = count === pairs
    game.classList.toggle('complete', complete)
    tally.textContent = complete ? 'All matched!' : count ? count + ' of ' + pairs + ' pairs' : 'Find the pairs'
    Array.from(stars.children).forEach((star, i) => star.classList.toggle('earned', i < count))
    const label = complete ? 'Play again' : 'New cards'
    again.setAttribute('aria-label', label)
    again.querySelector('span')!.textContent = label
  }

  function show(i: number, up: boolean) {
    const tile = tiles[i]
    const face = round.cards[i]
    const matched = round.matched.has(face)
    tile.classList.toggle('face-up', up)
    tile.classList.toggle('matched', matched)
    tile.disabled = matched
    const name = up ? face.replaceAll('-', ' ') + (matched ? ', matched' : '') : 'face down'
    tile.setAttribute('aria-label', 'Card ' + (i + 1) + ', ' + name)
  }

  function flip(i: number) {
    const face = round.cards[i]
    if (comparing || i === first || round.matched.has(face)) return
    scene.hint()
    if (first === undefined) {
      first = i
      show(i, true)
      sound.effect('tap')
      return
    }
    const other = first
    first = undefined
    if (round.cards[other] !== face) {
      show(i, true)
      sound.effect('bloop', .9)
      comparing = true
      const current = round
      scene.later(1150, () => {
        if (current !== round) return
        show(i, false)
        show(other, false)
        comparing = false
        scene.hint()
      })
      return
    }

    const moveFocus = document.activeElement === tiles[i]
    round.matched.add(face)
    show(i, true)
    show(other, true)
    remember()
    updateScore()
    const complete = round.matched.size === pairs
    sound.effect(complete ? 'ding' : 'pop', 1 + round.matched.size * .05)
    burst(tiles[other], 'stars', 7)
    burst(tiles[i], 'stars', 7)
    if (complete) {
      animate(again, 'hop')
      burst(score, 'stars', 18)
    }
    if (moveFocus) guide()?.focus()
  }

  function start(next: typeof round) {
    round = next
    first = undefined
    comparing = false
    game.dataset.pairs = String(pairs)
    options.forEach((item, i) => item.setAttribute('aria-pressed', String(levels[i] === pairs)))
    stars.innerHTML = icon('favourite').repeat(pairs)
    tiles = round.cards.map((face, i) => {
      const tile = pictureButton('', 'memory-card', () => flip(i))
      const back = el('span', 'memory-back')
      back.append(image('star'))
      const front = el('span', 'memory-front')
      const tick = el('span', 'memory-tick')
      tick.innerHTML = icon('tick')
      front.append(image(face), tick)
      tile.append(back, front)
      return tile
    })
    tiles.forEach((_, i) => show(i, round.matched.has(round.cards[i])))
    board.replaceChildren(...tiles)
    updateScore()
    remember()
    scene.guide(guide)
  }
  start(round)
}
