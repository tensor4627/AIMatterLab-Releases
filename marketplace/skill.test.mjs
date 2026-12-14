import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
const skill = join(import.meta.dirname, '../skills/aimlab-submit-tool')
const script = join(skill, 'scripts/prepare.mjs')
const sample = readFileSync(join(skill, 'assets/TOOL.md'), 'utf8')
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'market-skill-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return {
    root,
    run: (...args) =>
      spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', windowsHide: true }),
  }
}
test('stage an explicit selection from Markdown or MCP export without overwriting anything', (t) => {
  const { root, run } = fixture(t)
  mkdirSync(join(root, 'examples'))
  writeFileSync(join(root, 'TOOL.md'), sample)
  writeFileSync(join(root, 'examples/input.txt'), '2\n4\n')
  writeFileSync(join(root, 'examples/private.txt'), 'private')
  const doc = { content: sample, files: [{ path: 'examples/input.txt', content: '2\n4\n' }] }
  writeFileSync(join(root, 'export.json'), JSON.stringify(doc))
  const direct = run('TOOL.md', 'direct', 'examples/input.txt')
  const exported = run('export.json', 'exported')
  assert.equal(direct.status, 0, direct.stderr)
  assert.equal(exported.status, 0, exported.stderr)
  assert.equal(JSON.parse(direct.stdout).sha256, JSON.parse(exported.stdout).sha256)
  for (const dest of ['direct', 'exported']) {
    assert.deepEqual(readdirSync(join(root, dest, 'examples')), ['input.txt'])
    assert.equal(readFileSync(join(root, dest, 'TOOL.md'), 'utf8'), sample)
    assert.equal(readFileSync(join(root, dest, 'examples/input.txt'), 'utf8'), '2\n4\n')
  }
  assert.notEqual(run('export.json', 'exported').status, 0)
})
test('reject unsafe paths, duplicates, credentials and malformed attachments before writing', (t) => {
  const { root, run } = fixture(t)
  const f = (path) => ({ path, content: 'example' })
  for (const files of [
    [f('../escape')],
    [f('examples/../escape')],
    [f('examples/.env')],
    [f('examples/script.exe')],
    [f('examples/a'), f('examples/A')],
    [{ path: 'references/key', content: '-----BEGIN PRIVATE KEY-----' }],
    [{ path: 'examples/body', content: 42 }],
    [{ path: 'examples/pass', content: 'AIM1-' + 'x'.repeat(64) }],
    [f('examples/path'), f('examples/path/collision')],
  ]) {
    writeFileSync(join(root, 'export.json'), JSON.stringify({ content: sample, files }))
    assert.notEqual(run('export.json', 'forbidden').status, 0)
    assert.ok(!existsSync(join(root, 'forbidden')))
  }
})
