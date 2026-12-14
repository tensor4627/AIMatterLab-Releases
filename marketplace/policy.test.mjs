import { test } from 'node:test'
import assert from 'node:assert/strict'
import { authorize, fileAllowed, authorFor } from './policy.mjs'
const trust = { 14: 'trusted', 59: 'other' }
const actor = { login: 'trusted', id: 14 }
const path = 'marketplace/tools/trusted/xyz/'
test('accept a trusted author inside their own tool directory', () => {
  authorize(
    trust,
    actor,
    ['TOOL.md', 'examples/xyz.py', 'references/units.md'].map((f) => path + f),
  )
})
test('reject display-name impersonation, changed handles, unknown accounts and empty changes', () => {
  for (const account of [
    { login: 'trusted', id: 41 },
    { login: 'other', id: 14 },
    { login: 'new', id: 20 },
  ])
    assert.throws(() => authorize(trust, account, [path + 'TOOL.md']))
  assert.throws(() => authorize(trust, actor, []))
  assert.throws(() => authorFor({ 14: 'trusted', 15: 'trusted' }, 'trusted'))
})
test('reject crossing author boundaries or modifying publication and trust files', () => {
  for (const extra of [
    'marketplace/tools/other/xyz/TOOL.md',
    'marketplace/trusted-authors.json',
    '.github/workflows/market.yml',
    'marketplace/site/index.html',
    path + 'examples/../stuff',
    path + 'examples/secret.key',
    path + 'examples/.env',
    path + 'README.md',
  ])
    assert.throws(() => authorize(trust, actor, [path + 'TOOL.md', extra]))
  assert.equal(fileAllowed('TOOL.md'), true)
})
