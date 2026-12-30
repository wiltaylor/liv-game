import { sound, quiet, type Instruction } from './audio'
import { animate, button, el, icon, image } from './ui'

export class Scene {
  readonly stage = el('section', 'stage')
  readonly helper = button('Hear how to play', 'helper')
  readonly abort = new AbortController()
  private timers = new Set<number>()
  private hintTimer = 0
  private hand = el('span', 'hand')
  private target?: () => HTMLElement | undefined

  constructor(public prompt: Instruction) {
    this.hand.innerHTML = icon('hand')
    this.hand.setAttribute('aria-hidden', 'true')
    this.helper.append(image('koala'))
    this.helper.addEventListener('click', () => this.explain())
    this.stage.addEventListener('pointerdown', () => this.hint(), { passive: true })
  }

  explain(prompt = this.prompt) {
    if (sound.on) sound.say(prompt)
    animate(this.helper, 'wave')
    this.hint(350)
  }

  later(ms: number, fn: () => void) {
    const id = window.setTimeout(() => {
      this.timers.delete(id)
      fn()
    }, ms)
    this.timers.add(id)
  }

  guide(target: () => HTMLElement | undefined, delay = 5400) {
    this.target = target
    this.hint(delay)
  }

  clearHint() {
    this.hand.remove()
    window.clearTimeout(this.hintTimer)
  }

  hint(delay = 6000) {
    this.clearHint()
    this.hintTimer = window.setTimeout(() => {
      const item = this.target?.()
      if (item?.isConnected) {
        item.append(this.hand)
        this.hintTimer = window.setTimeout(() => this.hint(8500), 3600)
      }
    }, delay)
  }

  destroy() {
    this.abort.abort()
    this.clearHint()
    this.timers.forEach(id => window.clearTimeout(id))
    quiet()
  }
}
