import './jigsaw.css'
import { sound } from '../../shared/audio'
import { picturePicker } from '../../shared/picture-picker'
import type { Scene } from '../../shared/scene'
import { read, save } from '../../shared/storage'
import { animate, burst, button, el, icon, image, pictureButton, shuffle } from '../../shared/ui'
import { loadPuzzle, pieceShape, puzzles, sizes } from './puzzle'

export function playJigsaw(scene: Scene) {
  const last = read('jigsaw-picture')
  let page = Math.max(0, puzzles.findIndex(([id]) => id === last))
  let size = sizes.find(n => n === Number(read('jigsaw-size'))) ?? 2
  let puzzle: ReturnType<typeof loadPuzzle>
  let selected: number | undefined
  let drag: { id: number, x: number, y: number, piece: number } | undefined
  const spots: HTMLButtonElement[] = []
  const loose: HTMLButtonElement[] = []

  const game = el('div', 'jigsaw')
  const board = el('div', 'jigsaw-board')
  const cuts = el('div', 'jigsaw-cuts')
  const tray = el('div', 'jigsaw-tray')
  const ghost = el('div', 'moving-piece')
  ghost.hidden = true
  board.setAttribute('role', 'group')
  tray.setAttribute('role', 'group')
  tray.setAttribute('aria-label', 'Choose a piece')
  const nav = el('div', 'jigsaw-nav')
  const prev = pictureButton('Previous picture', 'round', () => turn(-1))
  const next = pictureButton('Next picture', 'round', () => turn(1))
  prev.innerHTML = icon('previous')
  next.innerHTML = icon('next')
  const browse = button('Choose a picture', 'round jigsaw-browse', gallery)
  browse.setAttribute('aria-haspopup', 'dialog')
  browse.innerHTML = icon('gallery')
  const label = el('span', 'jigsaw-label')
  const count = el('span', '')
  const name = el('strong', '')
  label.setAttribute('aria-live', 'polite')
  label.append(name, count)
  browse.append(label)
  nav.append(prev, browse, next)
  const levels = el('div', 'jigsaw-sizes')
  levels.setAttribute('role', 'group')
  levels.setAttribute('aria-label', 'Number of pieces')
  const options = sizes.map(n => {
    const option = button(n ** 2 + ' pieces', '', () => {
      if (size === n) return
      size = n
      save('jigsaw-size', String(size))
      turn(0)
    })
    const grid = el('span', 'jigsaw-size-icon')
    grid.style.setProperty('--cells', String(n))
    for (let i = 0; i < n ** 2; i++) grid.append(el('i', ''))
    option.append(grid, String(n ** 2))
    levels.append(option)
    return option
  })

  const win = el('div', 'jigsaw-win')
  const star = el('span', 'jigsaw-award')
  star.innerHTML = icon('favourite')
  const again = button('Play again', 'round', () => {
    puzzle.placed.clear()
    puzzle.store()
    turn(0)
  })
  again.innerHTML = icon('again')
  const forward = button('Next puzzle', 'round jigsaw-forward', () => {
    // Skip finished pictures when working through the book.
    let step = 1
    while (step < puzzles.length && loadPuzzle(puzzles[(page + step) % puzzles.length][0], size).finished()) step++
    turn(step === puzzles.length ? 1 : step)
  })
  forward.innerHTML = '<span>Next</span>' + icon('next')
  const winButtons = el('div', 'win-buttons')
  winButtons.append(again, forward)
  win.append(star, winButtons)
  game.append(nav, board, tray, levels)
  scene.stage.append(game, ghost)

  const { chooser, grid, showPicker } = picturePicker(scene)
  function gallery() {
    cancelDrag()
    grid.replaceChildren()
    puzzles.forEach(([id, title], index) => {
      const tile = button(title, 'jigsaw-thumbnail', () => {
        chooser.close()
        turn(index - page)
      })
      tile.append(image('jigsaw/' + id))
      if (page === index) tile.setAttribute('aria-current', 'page')
      const progress = loadPuzzle(id, size)
      if (progress.starred) {
        tile.insertAdjacentHTML('beforeend', icon('favourite'))
        tile.setAttribute('aria-description', 'Completed')
      } else if (progress.placed.size) {
        const progressText = progress.placed.size + ' / ' + size ** 2
        tile.append(el('span', '', progressText))
        tile.setAttribute('aria-description', progressText + ' pieces')
      }
      grid.append(tile)
    })
    showPicker('Pick a puzzle', 'jigsaw-list')
  }

  function guide() {
    if (drag || chooser.open) return
    if (puzzle.finished()) return forward
    if (selected !== undefined) return spots[selected]
    return loose.find(item => !item.hidden)
  }

  function choose(i: number) {
    if (selected === i || puzzle.placed.has(i)) return
    selected = i
    loose.forEach((piece, index) => piece.setAttribute('aria-pressed', String(index === i)))
    sound.effect('tap')
    scene.hint(2400)
  }

  function place(i: number) {
    const spot = spots[i]
    if (puzzle.placed.has(i)) return
    const keyboard = spot.matches(':focus-visible')
    if (selected === undefined) {
      animate(loose[i], 'nudge')
      scene.guide(() => loose[i], 100)
      return
    }
    if (selected !== i) {
      animate(loose[selected], 'nudge')
      scene.guide(guide, 200)
      return
    }
    selected = undefined
    puzzle.placed.add(i)
    puzzle.store()
    loose[i].hidden = true
    spot.disabled = true
    spot.setAttribute('aria-label', 'Piece ' + (i + 1) + ' in place')
    animate(spot, 'snap-in')
    scene.guide(guide)
    if (puzzle.finished()) {
      finish()
      animate(win, 'appear')
      burst(board, 'stars', 20)
      sound.effect('ding')
    } else {
      burst(spot, 'stars', 6)
      sound.effect('pop', .88 + puzzle.placed.size / size ** 2 * .42)
    }
    if (keyboard) guide()?.focus()
  }

  function finish() {
    game.classList.add('solved')
    tray.replaceWith(win)
    board.setAttribute('aria-label', name.textContent + ' completed')
  }

  function cancelDrag() {
    drag = undefined
    ghost.hidden = true
    game.querySelector('.lifting')?.classList.remove('lifting')
    game.querySelector('.fits')?.classList.remove('fits')
  }

  function fits(i: number, x: number, y: number) {
    const box = spots[i].getBoundingClientRect()
    const margin = Math.min(20, box.width * .17)
    return x > box.left - margin && x < box.right + margin && y > box.top - margin && y < box.bottom + margin
  }

  function buildPiece(i: number, src: string) {
    const shape = pieceShape(i, size, src)
    const number = i + 1
    const piece = pictureButton('Piece ' + number, 'jigsaw-piece', () => {
      if (!drag || drag.piece === i) {
        choose(i)
        scene.guide(guide, 2400)
        if (piece.matches(':focus-visible')) spots[i].focus()
      }
    })
    piece.dataset.piece = String(number)
    piece.setAttribute('aria-pressed', 'false')
    piece.innerHTML = shape.loose
    piece.hidden = puzzle.placed.has(i)
    loose[i] = piece
    const spot = pictureButton('Spot ' + number, 'jigsaw-spot', () => {
      if (!drag) place(i)
    })
    spot.dataset.spot = String(number)
    spot.innerHTML = shape.spot
    spot.disabled = piece.hidden
    if (piece.hidden) spot.setAttribute('aria-label', 'Piece ' + number + ' in place')
    spots[i] = spot
    cuts.append(spot)

    piece.addEventListener('pointerdown', event => {
      if (drag || event.button !== 0) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, piece: i }
      piece.setPointerCapture(event.pointerId)
    })
    piece.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return
      const { clientX: x, clientY: y } = event
      if (ghost.hidden) {
        if (Math.hypot(x - drag.x, y - drag.y) < 9) return
        choose(i)
        piece.classList.add('lifting')
        ghost.innerHTML = shape.moving
        ghost.style.width = spot.getBoundingClientRect().width + 'px'
        ghost.hidden = false
      }
      ghost.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
      spot.classList.toggle('fits', fits(i, x, y))
    })
    piece.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return
      const moved = !ghost.hidden
      cancelDrag()
      if (!moved) return
      if (fits(i, event.clientX, event.clientY)) place(i)
      else {
        animate(piece, 'nudge')
        scene.guide(guide, 500)
      }
    })
    piece.addEventListener('lostpointercapture', event => {
      if (drag?.id === event.pointerId) cancelDrag()
    })
  }

  function show() {
    cancelDrag()
    selected = undefined
    const [id, title] = puzzles[page]
    puzzle = loadPuzzle(id, size)
    game.style.setProperty('--size', String(size))
    game.classList.remove('solved')
    win.replaceWith(tray)
    name.textContent = title
    count.textContent = (page + 1) + ' / ' + puzzles.length
    browse.setAttribute('aria-description', title + ', ' + count.textContent)
    board.setAttribute('aria-label', title + ' puzzle')
    options.forEach((item, i) => item.setAttribute('aria-pressed', String(sizes[i] === size)))
    const photo = image('jigsaw/' + id, 'jigsaw-guide')
    cuts.replaceChildren()
    board.replaceChildren(photo, cuts)
    loose.length = spots.length = 0
    for (let i = 0; i < size ** 2; i++) buildPiece(i, photo.getAttribute('src')!)
    const order = shuffle(loose)
    if (order.every((item, i) => item === loose[i])) order.reverse()
    // Keep the other pieces still when a child picks one up.
    order.forEach((item, i) => {
      item.style.gridArea = (Math.floor(i / size) + 1) + ' / ' + (i % size + 1)
    })
    tray.replaceChildren(...order)
    if (puzzle.finished()) finish()
    scene.guide(guide)
  }

  function turn(delta: number) {
    page = (page + delta + puzzles.length) % puzzles.length
    save('jigsaw-picture', puzzles[page][0])
    show()
    sound.effect('bloop')
    animate(board, 'appear')
  }

  window.addEventListener('keydown', event => {
    if (chooser.open || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'ArrowLeft') turn(-1)
    if (event.key === 'ArrowRight') turn(1)
  }, { signal: scene.abort.signal })
  show()
}
