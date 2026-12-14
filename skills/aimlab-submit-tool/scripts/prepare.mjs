// Node 24. Stages only a specified document and its declared files. No network, Git or program execution.
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'

const [source, output, ...includes] = process.argv.slice(2)
if (!source || !output)
  throw Error('Usage: node prepare.mjs <TOOL.md | export.json> <new-folder> [examples/... references/...]')
const max = 1024 * 1024
function read(path, limit) {
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.size > limit) throw Error('Expected a small, ordinary text file')
  return new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path))
}
function clean(value) {
  if (
    typeof value !== 'string' ||
    /AIM1-[\w-]{64}|\0|-----BEGIN [^\n]*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)\w{20,}/.test(value)
  )
    throw Error('Invalid text or possible credential; review locally')
  return value.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')
}
const seen = new Set()
function safeParts(path) {
  if (
    typeof path !== 'string' ||
    !/^(examples|references)\//.test(path) ||
    /\.(key|pem|pfx|p12|exe|dll|so|zip|tar|gz|db|sqlite|env)$/i.test(path)
  )
    throw Error('Expected an examples/ or references/ text attachment')
  const parts = path.split('/')
  if (
    parts.length > 13 ||
    parts.some(
      (x) =>
        !x ||
        x.startsWith('.') ||
        /[\\:\x00-\x1f]|[. ]$/.test(x) ||
        /^(aux|con|prn|nul|com\d|lpt\d)(\.|$)/i.test(x),
    )
  )
    throw Error('Invalid attachment path')
  const key = path.normalize('NFC').toLowerCase()
  if (seen.has(key)) throw Error('Duplicate file')
  seen.add(key)
  return parts
}
const json = extname(source).toLowerCase() === '.json'
if (json && includes.length) throw Error('Export JSON already specifies its files')
const input = json
  ? JSON.parse(read(source, 2 * max))
  : { content: read(source, max), files: includes.map((path) => ({ path })) }
if (
  !input ||
  !Array.isArray(input.files) ||
  input.files.length > 128 ||
  Object.keys(input).some((k) => !['content', 'files'].includes(k))
)
  throw Error('Use the content and files object from tool_export')
const content = clean(input.content)
if (!/^---[ \t]*\n[\s\S]*?\n---[ \t]*\n[\s\S]*\S/.test(content))
  throw Error('Expected YAML front matter and Markdown instructions')
const base = realpathSync(dirname(resolve(source)))
let budget = max - Buffer.byteLength(content)
const files = input.files.map((f) => {
  if (!f || Object.keys(f).some((k) => !['path', 'content'].includes(k)))
    throw Error('Unexpected attachment fields')
  const parts = safeParts(f.path)
  let text = f.content
  if (!json) {
    let path = base
    for (const part of parts) {
      path = join(path, part)
      if (lstatSync(path).isSymbolicLink()) throw Error('Links cannot be submitted')
    }
    text = read(path, budget)
  }
  text = clean(text)
  budget -= Buffer.byteLength(text)
  return { path: f.path, content: text }
})
files.sort((a, b) => {
  const x = a.path.split('/'),
    y = b.path.split('/')
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1
  throw Error('A file path also names a directory')
})
if (Buffer.byteLength(JSON.stringify({ content, files })) > max) throw Error('Bundle exceeds 1 MiB')
const dest = resolve(output)
mkdirSync(dest) // never overlay an existing directory or working tree
for (const f of [{ path: 'TOOL.md', content }, ...files]) {
  const name = join(dest, f.path)
  mkdirSync(dirname(name), { recursive: true })
  writeFileSync(name, f.content, { flag: 'wx', encoding: 'utf8' })
}
const sha256 = createHash('sha256')
  .update(JSON.stringify([content, files.map((f) => [f.path, f.content])]))
  .digest('hex')
console.log(
  JSON.stringify(
    { folder: basename(dest), files: ['TOOL.md', ...files.map((f) => f.path)], sha256, stage: 'local-only' },
    null,
    2,
  ),
)
