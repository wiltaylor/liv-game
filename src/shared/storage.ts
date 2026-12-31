// Browsers may disable storage or run out of space. Play still works in memory.
const memory = new Map<string, string>()
const prefix = 'olivia-play-garden:'

export function read(key: string) {
  const value = memory.get(key)
  if (value !== undefined) return value
  try {
    return localStorage.getItem(prefix + key)
  } catch {
    return null
  }
}

export function save(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem(prefix + key, value)
    return true
  } catch {
    // Keep the session copy.
    return false
  }
}
