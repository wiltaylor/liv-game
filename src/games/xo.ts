import './xo.css'
import { sound } from '../shared/audio'
import type { Scene } from '../shared/scene'
import { animate, burst, button, el, icon, image, pictureButton } from '../shared/ui'

type Piece = 'X' | 'O'
const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]
const other = (piece: Piece): Piece => piece === 'X' ? 'O' : 'X'
const pieceImage = (piece: Piece) => image('xo-' + piece.toLowerCase())

export function playXO(scene: Scene) {
  const game = el('div', 'xo')
  const board = el('div', 'xo-board')
  board.setAttribute('role', 'group')
  board.setAttribute('aria-label', 'Three in a row')
  const status = el('div', 'xo-status')
  status.setAttribute('role', 'status')
  const controls = el('div', 'xo-controls')
  const moves: number[] = []
  let first: Piece = 'X'
  let finished = false
  const cells = Array.from({ length: 9 }, (_, i) => {
    const cell = pictureButton('', 'xo-cell', () => {
      if (finished || moves.includes(i)) return
      const piece = turn()
      moves.push(i)
      const token = pieceImage(piece)
      cell.append(token)
      animate(token, 'appear')
      update()
      if (finished) {
        sound.effect('ding')
        burst(status, 'stars', 14)
      } else sound.effect(piece === 'X' ? 'pop' : 'bloop')
    })
    board.append(cell)
    return cell
  })

  const undo = button('Undo move', 'round', () => {
    const last = moves.pop()
    if (last === undefined) return
    cells[last].replaceChildren()
    sound.effect('tap')
    update()
  })
  undo.innerHTML = icon('undo')
  const replay = button('New game', 'xo-again', () => {
    if (finished) first = other(first)
    moves.length = 0
    for (const cell of cells) cell.replaceChildren()
    sound.effect('bloop')
    update()
  })
  controls.append(undo, replay)
  game.append(status, board, controls)
  scene.stage.append(game)

  function turn() {
    return moves.length % 2 ? other(first) : first
  }

  function update() {
    const marks = Array<Piece | undefined>(9)
    moves.forEach((cell, i) => { marks[cell] = i % 2 ? other(first) : first })
    const wins = lines.filter(([a, b, c]) => marks[a] && marks[a] === marks[b] && marks[b] === marks[c])
    const winner = wins.length ? marks[wins[0][0]] : undefined
    finished = Boolean(winner) || moves.length === 9
    cells.forEach((cell, i) => {
      const mark = marks[i]
      cell.setAttribute('aria-label', 'Square ' + (i + 1) + ', ' + (mark ?? 'empty'))
      cell.setAttribute('aria-disabled', String(finished || Boolean(mark)))
      cell.classList.toggle('winning', wins.some(line => line.includes(i)))
    })
    board.querySelectorAll('.win-line').forEach(line => line.remove())
    for (const [a, , c] of wins) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      line.setAttribute('viewBox', '0 0 300 300')
      line.setAttribute('aria-hidden', 'true')
      line.classList.add('win-line')
      const at = (i: number) => (i % 3 * 100 + 50) + ' ' + (Math.floor(i / 3) * 100 + 50)
      line.innerHTML = '<path d="M' + at(a) + 'L' + at(c) + '" stroke="#ffc325" stroke-width="15" stroke-linecap="round"/>'
      board.append(line)
    }

    const piece = winner ?? turn()
    status.dataset.piece = piece
    const text = winner ? piece + ' wins!' : finished ? 'A draw!' : piece + '’s turn'
    status.replaceChildren(pieceImage(piece), el('span', '', text))
    if (finished && !winner) status.prepend(pieceImage(other(piece)))
    animate(status.firstElementChild as HTMLElement, 'appear')
    undo.disabled = !moves.length
    replay.disabled = !moves.length
    const label = finished ? 'Play again' : 'New game'
    replay.setAttribute('aria-label', label)
    replay.innerHTML = icon('again') + '<span>' + label + '</span>'
    game.classList.toggle('complete', finished)
    scene.guide(() => finished ? replay : cells.find((_, i) => !marks[i]), 8200)
  }
  update()
}
