export const rockets = ['Heart', 'Star', 'Rainbow', 'Flower', 'Planet'] as const
export type Rocket = typeof rockets[number]

type Spark = { x: number, y: number, colour: string, size: number, life: number }
type Bloom = { colour: string, petals: number, sprite?: { head: HTMLImageElement, diameter: number } }
export type Shell = {
  kind: Rocket, fromX: number, fromY: number, x: number, y: number,
  radius: number, sparks: Spark[], start: number, flight: number, popped: boolean, bloom?: Bloom
}

const gold = '#ffae29'
const lemon = '#ffde46'
const pink = '#ff3784'
const aqua = '#39eaff'
const lilac = '#ab72ff'
const mint = '#36ffab'
const colours = [pink, gold, lemon, mint, aqua, lilac]
const tau = Math.PI * 2

// Space the petal centres around the golden middle and leave a little
// darkness between neighbouring petals, even on the smallest screens.
function petalWidth(count: number) {
  return .51 * Math.sin(Math.PI / count)
}

// Give the sparks initial velocities that trace a silhouette at full bloom.
// The common drag and gravity keep them together as the shape falls away.
function pattern(kind: Rocket, bloom?: Bloom) {
  const sparks: Spark[] = []
  function spark(x: number, y: number, colour: string, size = 1) {
    sparks.push({ x, y, colour, size, life: .78 + Math.random() * .22 })
  }
  function ring(count: number, radius: number, colour: string) {
    for (let i = 0; i < count; i++) {
      const t = tau * i / count
      spark(radius * Math.cos(t), radius * Math.sin(t), colour, .88)
    }
  }
  switch (kind) {
    case 'Heart':
      for (let i = 0; i < 52; i++) {
        const t = tau * i / 52
        const y = -13 * Math.cos(t) + 5 * Math.cos(2 * t) + 2 * Math.cos(3 * t) + Math.cos(4 * t)
        spark(Math.sin(t) ** 3, (y - 2) / 16, i % 4 ? pink : '#ff90be')
      }
      break
    case 'Star':
      for (let i = 0; i < 10; i++) {
        const a = tau * i / 10 - Math.PI / 2
        const b = a + tau / 10
        for (let j = 0; j < 5; j++) {
          const outer = (i % 2 ? .5 : 1) * (1 - j / 5)
          const inner = (i % 2 ? 1 : .5) * j / 5
          spark(outer * Math.cos(a) + inner * Math.cos(b), outer * Math.sin(a) + inner * Math.sin(b),
            j ? gold : lemon, j ? 1 : 1.5)
        }
      }
      break
    case 'Rainbow':
      for (let i = 0; i < 42; i++) {
        const t = tau * i / 42
        const r = (i % 2 ? .63 : .94) + Math.random() * .16
        spark(Math.cos(t) * r, Math.sin(t) * r, colours[Math.floor(i / 7)], 1.25)
        if (i % 2) spark(Math.cos(t) * r * .54, Math.sin(t) * r * .54, lemon, .76)
      }
      break
    case 'Flower':
      if (bloom) {
        // Launch sparks along the outline of each petal.
        for (let i = 0; i < bloom.petals; i++) {
          const angle = tau * i / bloom.petals
          for (let j = 0; j < 8; j++) {
            const t = tau * j / 8
            const r = .64 + .36 * Math.cos(t)
            const side = petalWidth(bloom.petals) * Math.sin(t)
            spark(Math.sin(angle) * r + Math.cos(angle) * side,
              -Math.cos(angle) * r + Math.sin(angle) * side, bloom.colour, j ? .74 : 1.45)
          }
        }
        ring(11, .18, gold)
        break
      }
      for (let i = 0; i < 60; i++) {
        const t = tau * i / 60
        const r = .39 + .61 * Math.abs(Math.cos(3 * t))
        spark(Math.sin(t) * r, Math.cos(t) * r, i % 3 ? mint : aqua)
      }
      ring(12, .21, lemon)
      break
    case 'Planet':
      ring(32, .57, lilac)
      for (let i = 0; i < 42; i++) {
        const t = tau * i / 42
        spark(Math.cos(t), .22 * Math.sin(t) - .34 * Math.cos(t), i % 3 ? gold : lemon)
      }
      break
  }
  return sparks
}

export function shell(kind: Rocket, fromX: number, fromY: number, x: number, y: number, radius: number, flight: number, bloom?: Bloom): Shell {
  return { kind, fromX, fromY, x, y, radius, flight, bloom, sparks: pattern(kind, bloom), start: performance.now(), popped: false }
}

// A small reusable glow per colour is much cheaper than a shadow filter for
// every particle. Additive blending also lets the overlapping centres shine.
const lights = new Map<string, HTMLCanvasElement>()
function light(colour: string) {
  let sprite = lights.get(colour)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = sprite.height = 64
    const ctx = sprite.getContext('2d')!
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(.085, '#fffbd8')
    gradient.addColorStop(.16, colour)
    gradient.addColorStop(.35, colour + '88')
    gradient.addColorStop(1, colour + '00')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 64)
    lights.set(colour, sprite)
  }
  return sprite
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) {
  ctx.drawImage(light(colour), x - r, y - r, r * 2, r * 2)
}

function trail(ctx: CanvasRenderingContext2D, fromX: number, fromY: number, x: number, y: number, width: number, colour: string) {
  ctx.beginPath()
  ctx.moveTo(fromX, fromY)
  ctx.lineTo(x, y)
  ctx.lineWidth = width
  ctx.strokeStyle = colour
  ctx.stroke()
}

function rise(ctx: CanvasRenderingContext2D, shot: Shell, width: number, height: number, radius: number, t: number) {
  // Coordinates relative to the burst, with a curved, slowing ascent.
  const dx = (shot.fromX - shot.x) * width
  const dy = (shot.fromY - shot.y) * height
  const x = (u: number) => dx * (1 - u) + radius * .2 * Math.sin(Math.PI * u)
  const y = (u: number) => dy * (1 - u) * (1 - .6 * u)
  for (let i = 0; i < 28; i++) {
    const s = t - .021 * i
    if (s < 0) break
    ctx.globalAlpha = (1 - i / 28) ** 2
    trail(ctx, x(s), y(s), x(s - .021), y(s - .021), radius * .025, gold)
    glow(ctx, x(s) + radius * .004 * i * Math.sin(14 * i), y(s), radius * .065, lemon)
  }
  ctx.globalAlpha = 1
  glow(ctx, x(t), y(t), radius * .27, gold)
  glow(ctx, x(t), y(t), radius * .12, lemon)
  const sprite = shot.bloom?.sprite
  if (sprite?.head.naturalWidth) {
    const size = Math.min(width, height) * sprite.diameter * (1 - .82 * t ** 3)
    ctx.globalCompositeOperation = 'source-over'
    ctx.translate(x(t), y(t))
    ctx.rotate(.45 * Math.sin(Math.PI * t))
    ctx.drawImage(sprite.head, -size / 2, -size / 2, size, size)
  }
}

function drawPetals(ctx: CanvasRenderingContext2D, bloom: Bloom, spread: number, fall: number, elapsed: number) {
  ctx.save()
  ctx.translate(0, fall)
  ctx.scale(spread, spread)
  const width = petalWidth(bloom.petals)
  const intensity = Math.max(0, Math.min(1, (1 - elapsed) * 1.7))
  ctx.strokeStyle = ctx.fillStyle = bloom.colour
  for (let i = 0; i < bloom.petals; i++) {
    ctx.beginPath()
    ctx.ellipse(0, -.64, width, .36, 0, 0, tau)
    ctx.globalAlpha = .14 * intensity
    ctx.fill()
    ctx.lineWidth = .045
    ctx.stroke()
    ctx.globalAlpha = .85 * intensity
    ctx.lineWidth = .018
    ctx.stroke()
    ctx.rotate(tau / bloom.petals)
  }
  ctx.restore()
}

export const lifetime = 1950

export function drawShell(ctx: CanvasRenderingContext2D, shot: Shell, width: number, height: number, age: number, still: boolean) {
  const radius = Math.min(width, height) * shot.radius
  ctx.save()
  ctx.translate(shot.x * width, shot.y * height)
  ctx.lineCap = 'round'
  ctx.globalCompositeOperation = 'lighter'
  if (age < shot.flight) {
    rise(ctx, shot, width, height, radius, age / shot.flight)
  } else {
    const elapsed = (age - shot.flight) / lifetime
    const t = still ? .36 : elapsed
    const spread = 1 - Math.exp(-5.4 * t)
    const tail = Math.max(0, t - (shot.kind === 'Rainbow' ? .25 : .135))
    const behind = 1 - Math.exp(-5.4 * tail)
    const fall = .49 * t * t
    ctx.scale(radius, radius)
    if (shot.bloom) drawPetals(ctx, shot.bloom, spread, fall, elapsed)
    ctx.globalAlpha = Math.max(0, 1 - elapsed * 1.6)
    glow(ctx, 0, fall, .52, gold)
    shot.sparks.forEach(({ x, y, colour, size, life }, i) => {
      const strength = Math.max(0, Math.min(1, (life - elapsed) * 2.3)) * (shot.bloom ? .78 : 1)
      if (!strength) return
      const hx = x * spread
      const hy = y * spread + fall
      const tx = x * behind
      const ty = y * behind + .49 * tail * tail
      const twinkle = .83 + Math.sin(i * 15 + t * 33) * .17
      ctx.globalAlpha = strength * .42
      trail(ctx, tx, ty, hx, hy, .027 * size, colour)
      ctx.globalAlpha = strength * .72
      trail(ctx, (tx + hx) / 2, (ty + hy) / 2, hx, hy, .013 * size, colour)
      ctx.globalAlpha = strength
      glow(ctx, hx, hy, (.11 + .04 * size) * twinkle, colour)
      if (i % 5 === 0) {
        // Diamond glints at the ends of the brighter trails.
        const w = twinkle ** 4 * .063
        trail(ctx, hx, hy - w, hx, hy + w, .009, '#fffad6')
        trail(ctx, hx - w * .72, hy, hx + w * .72, hy, .009, '#fffad6')
      }
      if (i % 2 === 0) {
        const d = Math.sin(i * 39) * .21 + .76
        glow(ctx, hx * d, hy * d + t * .16, .052 * twinkle, i % 4 ? lemon : colour)
      }
    })
  }
  ctx.restore()
}
