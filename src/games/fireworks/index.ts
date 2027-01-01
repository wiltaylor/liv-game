import './fireworks.css'
import { sound } from '../../shared/audio'
import type { Scene } from '../../shared/scene'
import { animate, button, el, image, pictureButton } from '../../shared/ui'
import { drawShell, lifetime, rockets, shell, type Rocket, type Shell } from './sky'

export function launchFireworks(scene: Scene) {
  const { signal } = scene.abort
  const sky = button('Launch a firework', 'firework-sky')
  const canvas = el('canvas', '')
  canvas.setAttribute('aria-hidden', 'true')
  sky.append(canvas)
  const ctx = canvas.getContext('2d')!
  const rack = el('div', 'fireworks-rack')
  rack.setAttribute('role', 'group')
  rack.setAttribute('aria-label', 'Choose and launch a firework')
  const status = el('span', 'firework-status')
  status.setAttribute('role', 'status')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const show: Shell[] = []
  let width = 0
  let height = 0
  let frame = 0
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

  // A silent sample of the shapes greets the child. Leave the sky to them
  // after the first launch, and stop requesting frames when the sparks fade.
  const greeting = [
    shell('Heart', 0, 0, .25, .49, .18, 0),
    shell('Rainbow', 0, 0, .5, .34, .24, 0),
    shell('Star', 0, 0, .75, .49, .2, 0),
  ]
  function draw(now: number) {
    frame = 0
    ctx.clearRect(0, 0, width, height)
    if (!count) {
      const narrow = width < height
      greeting.forEach((shot, i) => {
        shot.x = i === 1 ? .5 : i === 0 ? .24 : .76
        shot.y = i === 1 ? .34 : narrow ? .56 : .5
        drawShell(ctx, shot, width, height, 710, true)
      })
    }
    for (let i = show.length - 1; i >= 0; i--) {
      const shot = show[i]
      const age = Math.max(0, now - shot.start)
      if (age >= shot.flight + lifetime) {
        show.splice(i, 1)
        continue
      }
      if (age >= shot.flight && !shot.popped) {
        sound.effect('crackle', .88 + Math.random() * .24)
        shot.popped = true
      }
      drawShell(ctx, shot, width, height, age, reduced.matches)
    }
    if (show.length) frame = requestAnimationFrame(draw)
  }

  function resize() {
    width = sky.clientWidth
    height = sky.clientHeight
    const scale = Math.min(devicePixelRatio, 2, 2400 / Math.max(width, height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    cancelAnimationFrame(frame)
    draw(performance.now())
  }
  const observer = new ResizeObserver(resize)
  observer.observe(sky)
  signal.addEventListener('abort', () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  })

  function fire(x: number, y: number) {
    const button = buttons[rockets.indexOf(selected)]
    const origin = button.getBoundingClientRect()
    const flight = reduced.matches ? 0 : 430 + Math.random() * 90
    const radius = (.17 + Math.random() * .085) * (width < height ? 1.2 : 1)
    // Keep the centre visible for little fingers tapping right at the edges.
    const shot = shell(selected, (origin.left + origin.width / 2) / width, (origin.top + origin.height * .34) / height,
      Math.max(.085, Math.min(.915, x)), Math.max(.19, Math.min(.69, y)), radius, flight)
    if (show.length >= 16) show.shift()
    show.push(shot)
    status.textContent = selected + ' firework ' + ++count
    if (flight) sound.effect('launch', 440 / flight)
    animate(button, 'fired')
    scene.hint()
    if (!frame) frame = requestAnimationFrame(draw)
  }

  // Trace a row of fireworks by sweeping a finger. Each hand can launch
  // independently, and a stationary finger never starts a continuous show.
  const touches = new Map<number, { x: number, y: number, time: number }>()
  function launchAt(event: PointerEvent) {
    const { clientX: x, clientY: y, pointerId: id, timeStamp: time } = event
    touches.set(id, { x, y, time })
    fire(x / width, y / height)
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
    if (distance > Math.min(width, height) * .14) launchAt(event)
  })
  sky.addEventListener('lostpointercapture', event => touches.delete(event.pointerId))
  sky.addEventListener('click', event => {
    if (event.detail === 0) fire(.22 + .56 * Math.random(), .25 + .33 * Math.random())
  })
  resize()
  scene.guide(() => buttons[rockets.indexOf(selected)], 4200)
}
