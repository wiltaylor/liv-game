import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { sep } from 'node:path'

const template = await readFile('scripts/worker.js', 'utf8')
const entries = await readdir('dist', { recursive: true, withFileTypes: true })
const paths = entries.filter(file => file.isFile() && file.name !== 'sw.js')
  .map(file => [...file.parentPath.split(sep).slice(1), file.name].join('/'))
  .sort()

// A new worker is needed even if only an unbundled picture or sound changes.
const digest = createHash('sha256').update(template)
for (const path of paths) digest.update(path).update(await readFile('dist/' + path))
const code = template
  .replace('__VERSION__', digest.digest('hex').slice(0, 16))
  .replace('/* files */ []', JSON.stringify(paths))
await writeFile('dist/sw.js', code)
