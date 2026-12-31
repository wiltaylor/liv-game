import { el } from '../../shared/ui'
import { crayons, type Page } from './book'

export function areas(svg: SVGSVGElement) {
  return [...svg.querySelectorAll<SVGGeometryElement>('[data-area]')]
}

export function display(area: SVGGeometryElement, page: Page) {
  const name = area.dataset.area!
  const colour = page.fills[name]
  area.setAttribute('fill', crayons[colour] ?? '#ffffff')
  area.setAttribute('aria-description', colour ?? 'Uncoloured')
}

export function illustration(page: Page, interactive = false) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 320 320')
  svg.setAttribute('stroke', '#493239')
  svg.setAttribute('stroke-width', '4.6')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  // Only our own vector drawings supply markup. Stored colours are applied separately.
  svg.innerHTML = page.picture.art
  if (interactive) {
    svg.setAttribute('role', 'group')
    svg.setAttribute('aria-label', page.picture.name)
  } else svg.setAttribute('aria-hidden', 'true')
  for (const area of areas(svg)) {
    display(area, page)
    if (!interactive) continue
    area.setAttribute('role', 'button')
    area.setAttribute('tabindex', '0')
    area.setAttribute('aria-label', area.dataset.area!)
  }
  return svg
}

// Use the actual painted outline, including curves and overlaps. Only widen
// the search for a near miss on paper, never when a different area was hit.
export function areaAt(svg: SVGSVGElement, x: number, y: number) {
  for (const radius of [0, 5, 10]) {
    const samples = radius ? 12 : 1
    for (let i = 0; i < samples; i++) {
      const angle = i * 2 * Math.PI / samples
      const hit = document.elementFromPoint(x + radius * Math.cos(angle), y + radius * Math.sin(angle))
      if (hit instanceof SVGGeometryElement && hit.dataset.area && svg.contains(hit)) return hit
    }
  }
}

// The middle of a wing can be a separate heart. Point the koala's hand at
// a spot that really belongs to the unfilled area.
export function hintPoint(area: SVGGeometryElement) {
  const rect = area.getBoundingClientRect()
  for (const v of [.5, .3, .7, .15, .85]) {
    for (const u of [.5, .3, .7, .15, .85]) {
      const x = rect.x + rect.width * u
      const y = rect.y + rect.height * v
      if (document.elementFromPoint(x, y) === area) return { x, y }
    }
  }
}

export async function downloadPicture(page: Page) {
  const art = illustration(page)
  art.setAttribute('width', '1600')
  art.setAttribute('height', '1600')
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(art))
  await img.decode()
  const canvas = el('canvas', '')
  canvas.width = canvas.height = 1600
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1600, 1600)
  ctx.drawImage(img, 0, 0)
  const link = el('a', '')
  link.download = 'play-garden-' + page.picture.id + '.png'
  link.href = canvas.toDataURL()
  link.click()
}
