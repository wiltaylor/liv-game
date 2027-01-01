import './fireworks.css'
import { fireworkShow } from './show'
import type { Scene } from '../../shared/scene'
import { animate, button, el, image, pictureButton } from '../../shared/ui'
import { drawShell, rockets, shell, type Rocket } from './sky'

export function launchFireworks(scene: Scene) {
  const sky = button('Launch a firework', 'firework-sky')
  const rack = el('div', 'fireworks-rack')
  rack.setAttribute('role', 'group')
  rack.setAttribute('aria-label', 'Choose and launch a firework')
  const status = el('span', 'firework-status')
  status.setAttribute('role', 'status')
  let count = 0
  let selected: Rocket = 'Rainbow'

  const buttons = rockets.map((kind, i) => {
    const item = pictureButton(kind + ' firework', 'firework-rocket', () => {
      selected = kind
      buttons.forEach((other, j) => other.setAttribute('aria-pressed', String(i === j)))
      const x = .5 + (i - 2) * .15 + (Math.random() - .5) * .18
      fire(x, .26 + Math.random() * .26)
    })
    item.setAttribute('aria-pressed', String(kind === selected))
    item.append(image('firework-' + kind.toLowerCase()))
    rack.append(item)
    return item
  })
  scene.stage.append(sky, rack, status)

  const greeting = [
    shell('Heart', 0, 0, .24, .5, .18, 0),
    shell('Rainbow', 0, 0, .5, .34, .24, 0),
    shell('Star', 0, 0, .76, .5, .2, 0),
  ]
  const launch = fireworkShow(scene, sky, (ctx, width, height) => {
    greeting.forEach((shot, i) => {
      shot.y = i === 1 ? .34 : width < height ? .56 : .5
      drawShell(ctx, shot, width, height, 710, true)
    })
  })

  function fire(x: number, y: number) {
    const button = buttons[rockets.indexOf(selected)]
    const origin = button.getBoundingClientRect()
    const { clientWidth: width, clientHeight: height } = sky
    const flight = 430 + Math.random() * 90
    const radius = (.17 + Math.random() * .085) * (width < height ? 1.2 : 1)
    // Keep the centre visible for little fingers tapping right at the edges.
    const shot = shell(selected, (origin.left + origin.width / 2) / width, (origin.top + origin.height * .34) / height,
      Math.max(.085, Math.min(.915, x)), Math.max(.19, Math.min(.69, y)), radius, flight)
    launch(shot)
    status.textContent = selected + ' firework ' + ++count
    animate(button, 'fired')
    scene.hint()
  }

  // Trace a row of fireworks by sweeping a finger. Each hand can launch
  // independently, and a stationary finger never starts a continuous show.
  const touches = new Map<number, { x: number, y: number, time: number }>()
  function launchAt(event: PointerEvent) {
    const { clientX: x, clientY: y, pointerId: id, timeStamp: time } = event
    touches.set(id, { x, y, time })
    fire(x / sky.clientWidth, y / sky.clientHeight)
  }
  sky.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    sky.setPointerCapture(event.pointerId)
    launchAt(event)
  })
  sky.addEventListener('pointermove', event => {
    const last = touches.get(event.pointerId)
    if (!last || event.timeStamp - last.time < 105) return
    const distance = Math.hypot(event.clientX - last.x, event.clientY - last.y)
    if (distance > Math.min(sky.clientWidth, sky.clientHeight) * .14) launchAt(event)
  })
  sky.addEventListener('lostpointercapture', event => touches.delete(event.pointerId))
  sky.addEventListener('click', event => {
    if (event.detail === 0) fire(.22 + .56 * Math.random(), .25 + .33 * Math.random())
  })
  scene.guide(() => buttons[rockets.indexOf(selected)], 4200)
}
