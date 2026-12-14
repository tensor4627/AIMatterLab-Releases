import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  newPass,
  owner,
  repo,
  ledgerPath,
  proofFor,
  proofId,
  available,
} from '../skills/aimlab-submit-tool/scripts/codes.mjs'
import { submit, publishedAuthor } from './credits.mjs'
import { manage } from './issue.mjs'
import { record } from './record.mjs'

const account = { login: 'tensor4627', id: Number(owner) }
const trust = { [owner]: account.login, 17: 'longterm' }
const alice = { login: 'contributor', id: 2001 }
const bob = { login: 'second', id: 2002 }
const path = (tool, user = alice, file = 'TOOL.md') => 'marketplace/tools/' + user.login + '/' + tool + '/' + file
function sample() {
  const { code, pass } = newPass()
  const ledger = { version: 1, passes: [pass] }
  const pr = {
    number: 34,
    body: proofFor(code, alice),
    user: alice,
    head: { sha: 'testsha' },
    base: { ref: 'main' },
  }
  return { ledger, pr, code }
}

test('owner issues 5 per code. Public records, receipts and proofs never carry the code', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'market-owner-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  let ledger = { version: 1, passes: [] },
    writes = 0
  const api = {
    dir,
    account,
    read: () => ({ value: ledger, sha: 'revision' }),
    write: (body) => {
      assert.equal(body.sha, 'revision')
      assert.equal(body.branch, 'main')
      ledger = JSON.parse(Buffer.from(body.content, 'base64').toString())
      ++writes
    },
  }
  assert.throws(() => manage(['issue'], { ...api, account: alice }))
  assert.throws(() => manage(['issue', '-1'], api))
  assert.equal(readdirSync(dir).length, 0)
  const batch = manage(['issue', '2'], api)
  assert.equal(new Set(batch.map((p) => p.id)).size, 2)
  assert.equal(readdirSync(dir).length, 2)
  for (const row of batch) {
    assert.equal(row.remaining, 5)
    const secret = readFileSync(row.file, 'utf8').trim()
    const proof = proofFor(secret, alice)
    assert.equal(proofId(proof, alice, ledger), row.id)
    assert(!JSON.stringify([ledger, batch, proof]).includes(secret))
  }
  assert.equal(manage(['list'], api).length, 2)
  assert.equal(manage(['revoke', batch[0].id], api)[0].remaining, 0)
  assert.equal(manage(['revoke', batch[0].id], api)[0].revoked, true)
  assert.equal(writes, 2)
  assert.equal(manage(['list'], api)[1].remaining, 5)
})

test('proof binds only to its GitHub ID and login, cannot be copied, forged or redeemed twice', () => {
  const { ledger, pr, code } = sample()
  const apply = (p) => submit(trust, ledger, p, [path('a', p.user)])
  assert.throws(() => apply({ ...pr, body: null }))
  assert.throws(() => apply({ ...pr, user: bob }))
  assert.throws(() => apply({ ...pr, user: { ...alice, id: 123 } }))
  assert.throws(() => apply({ ...pr, body: pr.body + pr.body }))
  assert.throws(() => apply({ ...pr, body: pr.body + code }))
  const signature = pr.body.split(':').at(-1)
  const tampered = (signature[0] === 'a' ? 'b' : 'a') + signature.slice(1)
  assert.throws(() => apply({ ...pr, body: pr.body.replace(signature, tampered) }))
  assert.throws(() => apply({ ...pr, body: proofFor(newPass().code, alice) }))
  assert.throws(() => apply({ ...pr, user: { ...account, id: alice.id }, body: null }))
  assert.equal(apply({ ...pr, user: account, body: null }).permanent, true)
  const first = apply(pr)
  assert.equal(first.remaining, 4)
  assert(!ledger.passes[0].author)
  assert.throws(() =>
    submit(trust, first.ledger, { ...pr, user: bob, body: proofFor(code, bob) }, [path('a', bob)]),
  )
  assert.throws(() => submit(trust, first.ledger, { ...pr, user: { ...alice, id: 123 }, body: null }, [path('a')]))
  assert.throws(() =>
    submit(trust, first.ledger, { ...pr, user: { ...alice, login: 'renamed' }, body: null }, [path('a')]),
  )
})

test('new tool names cost once even across rejection, reopened PR, resubmission and edits at zero', () => {
  const { ledger, pr } = sample()
  const first = submit(trust, ledger, pr, [path('a'), path('a', alice, 'examples/input.xyz')])
  const again = { ...pr, number: 51, body: null }
  assert.deepEqual(submit(trust, first.ledger, again, [path('a')]).ledger, first.ledger)
  const rest = ['a', 'b', 'c', 'd', 'e'].map((x) => path(x))
  assert.throws(() => submit(trust, first.ledger, again, [...rest, path('f')]), /本批未扣/)
  assert.equal(available(first.ledger.passes[0]), 4)
  const full = submit(trust, first.ledger, again, rest)
  assert.deepEqual(full.charged, ['b', 'c', 'd', 'e'])
  assert.equal(full.remaining, 0)
  assert.deepEqual(full.ledger.passes[0].entries[0], { tool: 'a', pr: 34 })
  assert.equal(submit(trust, full.ledger, pr, [path('a', alice, 'references/file.md')]).remaining, 0)
  assert.throws(() => submit(trust, full.ledger, again, [path('f')]), /剩余 0/)
  assert.deepEqual(submit(trust, full.ledger, again, rest, { requireRecorded: true }).charged, [])
  assert.throws(() => submit(trust, first.ledger, again, rest, { requireRecorded: true }), /Missing/)
})

test('permanent authors never spend. Limited authors have no rights outside their own submissions', () => {
  const { ledger, pr } = sample()
  const user = { id: 17, login: 'longterm' }
  assert.equal(submit(trust, ledger, { ...pr, user, body: null }, [path('abc', user)]).ledger, ledger)
  for (const extra of [
    ledgerPath,
    'marketplace/trusted-authors.json',
    path('x', bob),
    path('x', alice, 'references/../oops'),
    path('b', alice, 'examples/attachment'),
  ]) {
    assert.throws(() => submit(trust, ledger, pr, [path('a'), extra]))
  }
  assert.equal(available(ledger.passes[0]), 5)
  assert.throws(() => publishedAuthor(trust, ledger, alice.login, 'a'))
  const state = submit(trust, ledger, pr, [path('a')]).ledger
  state.passes[0].revoked = true
  assert.equal(publishedAuthor(trust, state, alice.login, 'a').id, String(alice.id))
  assert.throws(() => publishedAuthor(trust, state, alice.login, 'b'))
  assert.throws(() => submit(trust, state, pr, [path('b')]))
  assert.throws(() => submit(trust, state, { ...pr, body: null }, [path('a')]))
  const next = newPass()
  state.passes.push(next.pass)
  const current = submit(trust, state, { ...pr, body: proofFor(next.code, alice) }, [path('a'), path('b')])
  assert.equal(current.remaining, 4)
  assert.deepEqual(current.charged, ['b'])
})

function submissions(initial) {
  let ledger = initial,
    revision = 0
  const send = (pr, files, overrides = {}) => {
    const event = {
      repository: { owner: account, full_name: repo },
      number: pr.number,
      pull_request: pr,
      sender: pr.user,
      ...overrides,
    }
    const api = async (path, body) => {
      const prefix = 'pulls/' + pr.number
      if (path === prefix) return { ...pr, changed_files: files.length }
      if (path === prefix + '/files?per_page=100&page=1') return files
      if (path === 'contents/' + ledgerPath) {
        assert.equal(body.branch, 'main')
        if (body.sha !== 'sha' + revision) throw Object.assign(Error('conflict'), { status: 409 })
        ledger = JSON.parse(Buffer.from(body.content, 'base64').toString())
        ++revision
        return {}
      }
      const config = path === 'contents/marketplace/trusted-authors.json?ref=main'
      if (!config) assert.equal(path, 'contents/' + ledgerPath + '?ref=main')
      return {
        sha: 'sha' + revision,
        content: Buffer.from(JSON.stringify(config ? trust : ledger)).toString('base64'),
      }
    }
    return record(event, api)
  }
  return { send, read: () => ledger, writes: () => revision }
}

test('simultaneous submissions for last slot and reruns never double spend or go negative', async () => {
  const { ledger, pr } = sample()
  const { send, read, writes } = submissions(ledger)
  const first = ['a', 'b', 'c', 'd'].map((x) => ({ filename: path(x) }))
  const results = await Promise.all([send(pr, first), send(pr, first)])
  assert.deepEqual(results.map((x) => x.charged).sort(), [0, 4])
  const run = (tool, number) => send({ ...pr, number, body: null }, [{ filename: path(tool) }])
  const race = await Promise.allSettled([run('e', 35), run('f', 36)])
  assert.deepEqual(race.map((x) => x.status).sort(), ['fulfilled', 'rejected'])
  assert.equal(available(read().passes[0]), 0)
  assert.equal(writes(), 2)
  assert.equal((await send(pr, first)).charged, 0)
  assert.equal(writes(), 2)
})
test('only the first account to bind wins a concurrent claim. Renames and non-author events cannot spend', async () => {
  const { ledger, pr, code } = sample()
  const { send, writes } = submissions(ledger)
  const files = [{ filename: path('a') }]
  await assert.rejects(send(pr, files, { sender: bob }))
  await assert.rejects(send(pr, files, { repository: { owner: account, full_name: 'other/repo' } }))
  await assert.rejects(send(pr, [{ ...files[0], previous_filename: ledgerPath }]))
  assert.equal(writes(), 0)
  const second = { ...pr, user: bob, number: 77, body: proofFor(code, bob) }
  const race = await Promise.allSettled([send(pr, files), send(second, [{ filename: path('x', bob) }])])
  assert.deepEqual(race.map((x) => x.status).sort(), ['fulfilled', 'rejected'])
  assert.equal(writes(), 1)
})

test('oversized first PR does not claim a code. A second code replenishes but never recharges old names', () => {
  const { ledger, pr } = sample()
  const five = ['a', 'b', 'c', 'd', 'e'].map((x) => path(x))
  assert.throws(() => submit(trust, ledger, pr, [...five, path('f')]), /本批未扣/)
  assert.equal(ledger.passes[0].author, undefined)
  const first = submit(trust, ledger, pr, five)
  const next = newPass()
  first.ledger.passes.push(next.pass)
  const refill = { ...pr, number: 56, body: proofFor(next.code, alice) }
  const updated = submit(trust, first.ledger, refill, [path('a'), path('f')])
  assert.equal(updated.remaining, 4)
  assert.deepEqual(
    updated.ledger.passes.map((p) => p.entries.length),
    [5, 1],
  )
  assert.deepEqual(updated.charged, ['f'])
})
