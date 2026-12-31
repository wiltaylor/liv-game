import { read, save } from '../shared/storage'

export const paints = {
  red: '#fa5355', orange: '#ff922b', yellow: '#ffcf2c', green: '#40bf80',
  blue: '#3b9cf1', purple: '#9962df', pink: '#f565a9',
}

// The original three stamp names are also used in pre-book drawings.
export const stamps = [
  'parrot-perch', 'heart', 'star', 'butterfly', 'rainbow', 'unicorn',
  'sun', 'raincloud', 'moon', 'rocket', 'castle', 'dinosaur',
  'town-bunny-walk', 'koala', 'fox', 'bee', 'duck', 'hen',
  'cow', 'pig', 'horse', 'sheep', 'penguin', 'turtle',
  'octopus', 'whale', 'clownfish', 'beach-ball', 'bubble', 'smile',
  'triangle', 'square', 'circle', 'diamond', 'letter', 'present',
  'sunflower', 'daisy', 'tulip', 'violet', 'can', 'town-trees',
  'carrot', 'apple', 'strawberry', 'grapes', 'pear', 'lettuce',
  'apples', 'bread', 'ice-cream', 'books', 'helmet', 'train',
  'yellow-car', 'town-bunny-right', 'town-koala-right', 'town-fox-right', 'town-koala-walk', 'town-fox-walk',
  'town-house', 'town-shop', 'town-farm', 'town-bakery', 'town-school', 'town-fire-station',
  'town-ice-cream-shop', 'town-playground', 'giggle', 'shoot', 'pot', 'yay',
]

export function stampName(name: string) {
  const names: Record<string, string> = {
    'parrot-perch': 'Cheeky Parrot', 'town-bunny-walk': 'bunny', 'town-koala-walk': 'koala in overalls',
    'town-fox-walk': 'fox in overalls', 'town-bunny-right': 'bunny car', 'town-koala-right': 'koala truck',
    'town-fox-right': 'fox car', can: 'watering can', yay: 'happy bunny', shoot: 'sprout',
  }
  return names[name] ?? name.replace(/^town-/, '').replaceAll('-', ' ')
}

export type Point = [number, number]
export interface Stroke {
  tool: string
  points: Point[]
  ratio: number
  span?: number
}
type Action = Stroke | 'clear'
interface SavedPage {
  id: number
  edited: number
  starred: boolean
  strokes: Stroke[]
}
interface Page {
  id: number
  edited: number
  starred: boolean
  actions: Action[]
  redo: Action[]
}

export function visible(page: Page) {
  return page.actions.slice(page.actions.lastIndexOf('clear') + 1) as Stroke[]
}

export function blank(page: Page) {
  return !page.actions.length || page.actions.at(-1) === 'clear'
}

function valid(strokes: Stroke[]) {
  return Array.isArray(strokes) && strokes.every(item => item &&
    (Object.hasOwn(paints, item.tool) || item.tool === 'eraser' || stamps.includes(item.tool)) &&
    Number.isFinite(item.ratio) && item.ratio > 0 &&
    (item.span === undefined || (Number.isFinite(item.span) && item.span > 0)) &&
    Array.isArray(item.points) && item.points.length > 0 &&
    item.points.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)))
}

function legacyDrawing(): SavedPage[] {
  try {
    const strokes = JSON.parse(read('painting-v1') ?? '[]')
    if (valid(strokes) && strokes.length) return [{ id: 1, edited: 1, starred: false, strokes }]
  } catch {
    // Leave an unreadable sketch untouched.
  }
  return []
}

const recentLimit = 20
const fallbackKey = 'sketchbook-backup'
const positionKey = 'sketchbook-position'

function restore() {
  try {
    const data: SavedPage[] = JSON.parse(read(fallbackKey) ?? 'null')
    if (Array.isArray(data)) return data
  } catch {
    // A full or unavailable browser store should not prevent play.
  }
  return legacyDrawing()
}

// Written once per finished stroke. The object store keeps each picture
// independent, so a long book doesn't need copying each time Olivia draws.
function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('olivia-play-garden:sketchbook', 1)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('pages', { keyPath: 'id' })
      for (const page of restore()) store.put(page)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('The picture book is still open elsewhere.'))
  })
}

function readPages(db: IDBDatabase) {
  return new Promise<SavedPage[]>((resolve, reject) => {
    const request = db.transaction('pages').objectStore('pages').getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function snapshot(page: Page): SavedPage {
  return { id: page.id, edited: page.edited, starred: page.starred, strokes: visible(page) }
}

export class Sketchbook {
  readonly pages: Page[]
  current: Page
  unsaved = false
  onSaveError?: () => void

  constructor(data: SavedPage[], private database?: IDBDatabase) {
    this.pages = data.filter(item => item && Number.isFinite(item.id) && valid(item.strokes))
      .map(({ id, edited, starred, strokes }) => ({ id, edited, starred, actions: strokes, redo: [] }))
    const saved = read(positionKey)
    this.current = this.pages.find(p => p.id === Number(saved)) ?? this.pages.at(-1) ?? this.append()
    if (saved === 'new' && !blank(this.current)) this.current = this.append()
  }

  private append() {
    const id = Math.max(Date.now(), (this.pages.at(-1)?.id ?? 0) + 1)
    const page: Page = { id, edited: id, starred: false, actions: [], redo: [] }
    this.pages.push(page)
    return page
  }

  goTo(page: Page) {
    this.current = page
    save(positionKey, blank(page) ? 'new' : String(page.id))
  }

  newPage() {
    const last = this.pages.at(-1)!
    this.goTo(blank(last) && !last.actions.length && !last.redo.length ? last : this.append())
  }

  // A finger on a favourite draws on a copy. The original is safe even if
  // the child subsequently clears the page or closes the game.
  copyFavourite() {
    const strokes = visible(this.current)
    this.newPage()
    this.current.actions = strokes
  }

  changed() {
    const page = this.current
    page.edited = Date.now()
    this.goTo(page)
    const recent = this.pages.filter(p => !p.starred && !blank(p))
    let oldest: Page | undefined
    if (recent.length > recentLimit) {
      oldest = recent.reduce((a, b) => a.edited <= b.edited ? a : b)
      this.pages.splice(this.pages.indexOf(oldest), 1)
    }

    if (this.database) {
      try {
        const tx = this.database.transaction('pages', 'readwrite')
        const store = tx.objectStore('pages')
        if (blank(page)) store.delete(page.id)
        else store.put(snapshot(page))
        if (oldest) store.delete(oldest.id)
        tx.onabort = () => this.failed()
        // Commit now. Waiting for the browser's next idle turn can lose
        // the last edit if the app is closed or reloaded straight away.
        tx.commit?.()
        return
      } catch {
        this.failed()
        return
      }
    }
    if (!save(fallbackKey, JSON.stringify(this.pages.filter(p => !blank(p)).map(snapshot)))) this.failed()
  }

  private failed() {
    this.unsaved = true
    this.onSaveError?.()
  }
}

let session: Promise<Sketchbook> | undefined

export function openBook() {
  session ??= (async () => {
    try {
      const db = await openDatabase()
      return new Sketchbook(await readPages(db), db)
    } catch {
      return new Sketchbook(restore())
    }
  })()
  return session
}
