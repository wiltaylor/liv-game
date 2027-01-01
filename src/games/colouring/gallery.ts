import { picturePicker } from '../../shared/picture-picker'
import type { Scene } from '../../shared/scene'
import { button, el, icon } from '../../shared/ui'
import { collections, type Page } from './book'
import { areas, downloadPicture, illustration } from './sheet'

export function colouringGallery(scene: Scene, pages: Page[], current: () => Page, turn: (page: Page) => void) {
  const { chooser, grid, showPicker } = picturePicker(scene, 'Download this picture', () => downloadPicture(current()))
  const tabs = el('div', 'colour-tabs')
  const all = button('All pictures', '', () => list(pages))
  const topics = button('Topics', '', showTopics)
  const mine = button('My colours', '', () => list(pages.filter(page => !page.blank), mine))
  all.innerHTML = icon('book') + 'All'
  topics.innerHTML = icon('gallery') + 'Topics'
  mine.innerHTML = icon('favourite') + 'Mine'
  tabs.append(all, topics, mine)
  chooser.insertBefore(tabs, grid)

  // The gallery has hundreds of pictures. Leave offscreen tiles as buttons
  // until their drawings are close enough to see.
  const previews = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || !grid.contains(entry.target)) continue
      const tile = entry.target as HTMLButtonElement
      tile.replaceChildren(illustration(pages[Number(tile.dataset.page)]))
      previews.unobserve(tile)
    }
  }, { root: grid, rootMargin: '300px' })
  chooser.addEventListener('close', () => { if (!chooser.open) previews.disconnect() })
  scene.abort.signal.addEventListener('abort', () => previews.disconnect())

  function select(tab: HTMLButtonElement) {
    previews.disconnect()
    grid.replaceChildren()
    grid.scrollTop = 0
    for (const item of [all, topics, mine]) item.setAttribute('aria-pressed', String(item === tab))
  }

  function list(items: Page[], tab = all, heading?: string) {
    select(tab)
    if (heading) grid.append(el('strong', 'colour-topic-name', heading))
    for (const item of items) {
      const tile = button(item.picture.name, 'colour-thumbnail', () => {
        chooser.close()
        turn(item)
      })
      if (item === current()) tile.setAttribute('aria-current', 'page')
      if (!item.blank) tile.setAttribute('aria-description', 'Has colours')
      tile.dataset.page = String(pages.indexOf(item))
      grid.append(tile)
      previews.observe(tile)
    }
    if (chooser.open) grid.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }

  function showTopics() {
    select(topics)
    for (const { name, pictures } of collections) {
      const items = pages.filter(page => pictures.includes(page.picture))
      const tile = button(name, 'colour-topic', () => list(items, topics, name))
      // Give readers and non-readers alike a way to recognise each subject.
      const cover = illustration(items[0])
      const paints = ['#ffac67', '#ffed9a', '#ffc3dc', '#92daea', '#aec878', '#e3baf1']
      areas(cover).forEach((area, i) => area.setAttribute('fill', paints[i % paints.length]))
      tile.append(cover, el('span', '', name))
      grid.append(tile)
    }
  }

  function openGallery() {
    mine.disabled = !pages.some(page => !page.blank)
    list(pages)
    showPicker('Pick a picture', 'colouring-list', !current().blank)
  }
  return { chooser, openGallery }
}
