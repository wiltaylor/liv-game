import { read, save } from './storage'

type Effect = 'pop' | 'bloop' | 'crunch' | 'ding' | 'water' | 'tap' | 'chirp' | 'launch' | 'crackle'
export type Animal = 'cow' | 'pig' | 'sheep' | 'horse' | 'duck' | 'hen'
type Clip = Effect | Animal

let enabled = read('sound') !== 'off'
let context: AudioContext | undefined
let scene = 0
let lastCall = 0
let animalCall: AudioBufferSourceNode | undefined
const playing = new Set<AudioBufferSourceNode>()
const sounds = new Map<Clip, Promise<AudioBuffer>>()

function unlock() {
  if (!enabled || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume().catch(() => {})
  } catch {
    // The game can be played visually without audio permission.
  }
  return context
}

// Resume inside a user gesture, including the first touch on mobile Safari.
window.addEventListener('pointerdown', unlock, { passive: true })
window.addEventListener('pointerup', unlock, { passive: true })
window.addEventListener('keydown', unlock)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quiet()
})

function load(clip: Clip, audio: AudioContext) {
  let buffer = sounds.get(clip)
  if (!buffer) {
    buffer = fetch('./audio/' + clip + '.mp3')
      .then(response => response.arrayBuffer())
      .then(data => audio.decodeAudioData(data))
      .catch(error => {
        sounds.delete(clip)
        throw error
      })
    sounds.set(clip, buffer)
  }
  return buffer
}

async function play(clip: Clip, animal: boolean, volume: number, speed = 1) {
  const audio = unlock()
  if (!audio || document.hidden) return
  const current = scene
  const order = animal ? ++lastCall : 0
  if (animal) animalCall?.stop()
  try {
    const data = await load(clip, audio)
    if (current !== scene || (animal && order !== lastCall) || document.hidden) return
    if (!animal && playing.size >= 5) return

    const source = audio.createBufferSource()
    const gain = audio.createGain()
    gain.gain.value = volume
    source.buffer = data
    source.playbackRate.value = speed
    source.connect(gain).connect(audio.destination)
    if (animal) animalCall = source
    playing.add(source)
    source.onended = () => {
      playing.delete(source)
      if (source === animalCall) animalCall = undefined
    }
    source.start()
  } catch {
    // Images and animated hints are independent of network/audio availability.
  }
}

export function quiet() {
  scene++
  for (const source of playing) source.stop()
  playing.clear()
  animalCall = undefined
}

export const sound = {
  get on() { return enabled },
  toggle() {
    enabled = !enabled
    save('sound', enabled ? 'on' : 'off')
    if (!enabled) quiet()
    else unlock()
  },
  animal(clip: Animal) { void play(clip, true, 0.68) },
  effect(clip: Effect, speed = 1) { void play(clip, false, 0.53, speed) },
}
