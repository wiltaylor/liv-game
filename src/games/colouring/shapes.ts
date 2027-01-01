// Original line drawings use a 320 × 320 page. Only named regions take paint.
// Details like eyes, whiskers and highlights let taps through to the shape below.
export function picture(id: string, name: string, ...parts: string[]) {
  return { id, name, art: parts.join('') }
}

export function path(name: string, d: string) {
  return `<path data-area="${name}" d="${d}Z"/>`
}

export function oval(name: string, x: number, y: number, rx: number, ry = rx) {
  return `<ellipse data-area="${name}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`
}

export function box(name: string, x: number, y: number, w: number, h: number, r = 10) {
  return `<rect data-area="${name}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
}

export function line(d: string, width = 4) {
  return `<path d="${d}" fill="none" stroke-width="${width}"/>`
}

export function dot(x: number, y: number, rx: number, ry = rx, paint = '#493038') {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint}" stroke="none"/>`
}

export function shine(x: number, y: number, r: number) {
  return dot(x, y, r, r, '#ffffffbb')
}

export function turn(angle: number, x: number, y: number, ...art: string[]) {
  return `<g transform="rotate(${angle} ${x} ${y})">${art.join('')}</g>`
}

export function pair(draw: (side: string) => string) {
  return draw('Left') + '<g transform="translate(320 0) scale(-1 1)">' + draw('Right') + '</g>'
}

export function eye(x: number, y: number, r = 7) {
  return dot(x, y, r, r * 1.2) + dot(x - r * .28, y - r * .4, r * .35, r * .35, 'white')
}

export function face(x: number, y: number, size = 1, mood: 'happy' | 'sleepy' | 'laughing' = 'happy') {
  const eyes = mood === 'sleepy' ? line('M-34 0q9 12 18 0M16 0q9 12 18 0') : eye(-25, 0) + eye(25, 0)
  const mouth = mood === 'laughing'
    ? '<path d="M-10 8q10 3 20 0C9 27-9 27-10 8Z" fill="#fa7d87" stroke-width="3.4"/>'
    : line('M-8 8Q0 20 8 8')
  return `<g transform="translate(${x} ${y}) scale(${size})">${eyes}${mouth}`
    + dot(-35, 13, 8, 5, '#ff9fa7') + dot(35, 13, 8, 5, '#ff9fa7') + '</g>'
}

function motif(name: string, x: number, y: number, size: number, d: string) {
  return `<g transform="translate(${x} ${y}) scale(${size / 50})" stroke-width="${210 / size}">${path(name, d)}</g>`
}

export function heart(name: string, x: number, y: number, size: number) {
  return motif(name, x, y, size, 'M0 22C-8 15-25 4-25-9C-25-24-7-29 0-15C7-29 25-24 25-9C25 4 8 15 0 22')
}

export function star(name: string, x: number, y: number, size: number) {
  return motif(name, x, y, size, 'M-4-22Q0-29 4-22L10-11L22-9Q29-8 24-2L15 7L17 19Q18 26 11 23L0 17L-11 23Q-18 26-17 19L-15 7L-24-2Q-29-8-22-9L-10-11')
}

export function rays(count: number, x: number, y: number, draw: (n: number) => string) {
  return Array.from({ length: count }, (_, i) => turn(i * 360 / count, x, y, draw(i + 1))).join('')
}

export function flower(name: string, x: number, y: number, size: number) {
  return motif(name, x, y, size, 'M-8-15C-9-30 9-30 8-15C21-24 30-8 17 0C30 8 21 24 8 15C9 30-9 30-8 15C-21 24-30 8-17 0C-30-8-21-24-8-15')
    + oval(name + ' centre', x, y, size * .15)
}

export function leaf(name: string, x: number, y: number, size: number, angle = 0) {
  return turn(angle, x, y,
    motif(name, x, y, size, 'M-25 0Q-6-30 25 0Q4 30-25 0'),
    line('M' + (x - size / 2) + ' ' + y + 'h' + size * .58, 3))
}

export function cloud(name: string, x: number, y: number, size: number) {
  return motif(name, x, y, size, 'M-16 12C-30 12-28-5-15-5Q-13-14-6-11C-2-24 17-17 15-5C29-6 29 12 16 12')
}

export function sun(x: number, y: number, r: number) {
  return oval('Sun', x, y, r) + rays(8, x, y, () => line('M' + x + ' ' + (y - r - 7) + 'v-10', 5))
}
