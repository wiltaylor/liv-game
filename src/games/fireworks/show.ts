import { sound } from '../../shared/audio'
import type { Scene } from '../../shared/scene'
import { el } from '../../shared/ui'
import { drawShell, lifetime, type Shell } from './sky'

// A scene owns one canvas. A static preview can fill the sky until the first
// launch, then we only request frames while a firework is in flight or lit.
export function fireworkShow(scene: Scene, host: HTMLElement, preview: (ctx: CanvasRenderingContext2D, width: number, height: number) => void) {
  const canvas = el('canvas', 'firework-canvas')
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)
  const ctx = canvas.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const shots: Shell[] = []
  let width = 0
  let height = 0
  let frame = 0
  let started = false

  function draw(now: number) {
    frame = 0
    ctx.clearRect(0, 0, width, height)
    if (!started) preview(ctx, width, height)
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i]
      const age = Math.max(0, now - shot.start)
      if (age >= shot.flight + lifetime) {
        shots.splice(i, 1)
        continue
      }
      if (age >= shot.flight && !shot.popped) {
        sound.effect('crackle', .88 + Math.random() * .24)
        shot.popped = true
      }
      drawShell(ctx, shot, width, height, age, reduced.matches)
    }
    if (shots.length) frame = requestAnimationFrame(draw)
  }

  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    const scale = Math.min(devicePixelRatio, 2, 2400 / Math.max(width, height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    cancelAnimationFrame(frame)
    draw(performance.now())
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  scene.abort.signal.addEventListener('abort', () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  })

  return (shot: Shell) => {
    started = true
    if (reduced.matches) shot.flight = 0
    if (shots.length >= 16) shots.shift()
    shots.push(shot)
    if (shot.flight) sound.effect('launch', 440 / shot.flight)
    if (!frame) frame = requestAnimationFrame(draw)
  }
}
