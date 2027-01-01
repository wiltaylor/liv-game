import './style.css'
import './games/games.css'
import { sound } from './shared/audio'
import { fullscreenButton, installButton } from './shared/install'
import { updateButton } from './shared/update'
import { Scene } from './shared/scene'
import { animate, button, el, enablePictureTouches, icon, image, pictureButton } from './shared/ui'
import { playBubbles } from './games/bubbles'
import { feedBunny, matchShapes } from './games/matching'
import { paint } from './games/artist'
import { visitFarm } from './games/farm'
import { plantGarden } from './games/garden'
import { cheekyParrot } from './games/parrot'
import { buildTown } from './games/town'
import { playXO } from './games/xo'
import { colourIn } from './games/colouring'
import { playJigsaw } from './games/jigsaw'
import { launchFireworks } from './games/fireworks'
import { playMemory } from './games/memory'
import { popFlowers } from './games/flowers'

const games = {
  bubbles: { title: 'Bubble Pop', play: playBubbles },
  bunny: { title: 'Feed Bunny', play: feedBunny },
  artist: { title: 'Little Artist', play: paint },
  farm: { title: 'Animal Farm', play: visitFarm },
  garden: { title: 'My Garden', play: plantGarden },
  shapes: { title: 'Shape Match', play: matchShapes },
  parrot: { title: 'Cheeky Parrot', play: cheekyParrot },
  town: { title: 'Tiny Town', play: buildTown },
  xo: { title: 'X & O', play: playXO },
  colouring: { title: 'Colouring In', play: colourIn },
  jigsaw: { title: 'Jigsaw', play: playJigsaw },
  fireworks: { title: 'Fireworks', play: launchFireworks },
  memory: { title: 'Memory', play: playMemory },
  flowers: { title: 'Flower Pop', play: popFlowers },
}
type GameId = keyof typeof games
const ids = Object.keys(games) as GameId[]
const title = 'Olivia’s Play Garden'
const root = document.querySelector<HTMLElement>('#app')!
let scene: Scene
let previous: GameId | undefined

function openGame(id: GameId) {
  history.pushState({ fromGarden: true }, '', '#' + id)
  render()
}

function home() {
  if (history.state?.fromGarden) {
    history.back()
  } else {
    history.replaceState(null, '', location.pathname + location.search)
    render()
  }
}

function muteButton() {
  const toggle = button('', 'round sound', () => {
    sound.toggle()
    update()
    if (sound.on) sound.effect('bloop')
  })
  function update() {
    toggle.innerHTML = icon(sound.on ? 'sound' : 'muted')
    toggle.setAttribute('aria-label', sound.on ? 'Mute sound' : 'Turn sound on')
  }
  update()
  return toggle
}

function menu() {
  const group = el('div', 'menu')
  const masthead = el('header', 'masthead')
  const logo = el('h1', 'logo')
  logo.setAttribute('aria-label', title)
  for (const word of title.split(' ')) {
    const part = el('span', 'word', word)
    part.dataset.word = word
    part.setAttribute('aria-hidden', 'true')
    logo.append(part)
  }

  const koala = scene.helper
  koala.classList.add('peeking')
  koala.setAttribute('aria-label', 'Show me a game')
  koala.replaceChildren(image('peek'))
  const bee = el('span', 'bee')
  bee.innerHTML = '<svg aria-hidden="true" viewBox="0 0 125 66"><path d="M3 51C31 80 78 44 56 32C35 19 35 67 99 23" fill="none" stroke="#734624" stroke-width="2.4" stroke-dasharray="5 7" stroke-linecap="round"/></svg>'
  bee.append(image('bee'))
  masthead.append(logo, koala, bee)

  const choices = el('nav', 'choices')
  choices.setAttribute('aria-label', 'Choose a game')
  for (const id of ids) {
    const { title } = games[id]
    const card = pictureButton(title, 'choice', () => openGame(id))
    card.id = 'play-' + id
    const illustration = image(id, 'cover')
    const label = el('span', 'label', title)
    card.append(illustration, label)
    choices.append(card)
  }
  group.append(masthead, choices)
  const butterfly = image('butterfly', 'butterfly')
  const actions = el('div', 'menu-actions')
  actions.append(installButton, fullscreenButton, updateButton)
  root.append(group, butterfly, actions)
  scene.guide(() => choices.querySelector('button')!, 10500)
  if (previous) document.getElementById('play-' + previous)?.focus({ preventScroll: true })
  previous = undefined
}

function game(id: GameId) {
  const selected = games[id]
  const back = button('Home', 'round home', home)
  back.innerHTML = icon('home')
  const header = el('header', 'game-heading')
  const heading = el('h1', 'game-title', selected.title)
  heading.tabIndex = -1
  header.append(scene.helper, heading)
  scene.stage.setAttribute('aria-label', selected.title)
  root.append(back, header, scene.stage)
  heading.focus({ preventScroll: true })
  selected.play(scene)
  previous = id
}

function render() {
  scene?.destroy()
  const key = location.hash.slice(1) as GameId
  const id = ids.includes(key) ? key : undefined
  document.title = id ? games[id].title + ' · ' + title : title
  root.dataset.page = id ?? 'menu'
  scene = new Scene()
  const effects = el('div', 'effects')
  effects.id = 'effects'
  effects.setAttribute('aria-hidden', 'true')
  root.replaceChildren(effects, muteButton())
  if (id) game(id)
  else menu()
  animate(root, 'enter')
}

window.addEventListener('popstate', render)
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && previous && !document.querySelector('dialog[open]')) home()
})
root.addEventListener('contextmenu', event => event.preventDefault())
enablePictureTouches(root)
render()
