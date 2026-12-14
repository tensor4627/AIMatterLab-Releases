// A receipt identifies a submission, independent of review outcome or version.
import assert from 'node:assert/strict'
import { authorize, authorFor } from './policy.mjs'
import { available, mine, proofId } from '../skills/aimlab-submit-tool/scripts/codes.mjs'

export function encodeLedger(ledger) {
  assert(ledger.version === 1 && Array.isArray(ledger.passes), 'Unsupported market ledger')
  const bytes = Buffer.from(JSON.stringify(ledger, null, 2) + '\n')
  assert(bytes.length < 1000000, 'Split the ledger before exceeding the GitHub Contents API limit')
  return bytes.toString('base64')
}

function identity(trust, ledger, user) {
  const id = String(user.id)
  const { login } = user
  const accounts = [
    ...Object.entries(trust).map(([id, login]) => ({ id, login })),
    ...ledger.passes.flatMap((p) => (p.author ? [p.author] : [])),
  ]
  for (const a of accounts) {
    if (a.id === id || a.login.toLowerCase() === login.toLowerCase())
      assert(a.id === id && a.login === login, 'GitHub identity changed. Ask the owner to check the account.')
  }
  return { id, login }
}

// Historical entries survive revocation. They never give publication rights for other tools.
export function publishedAuthor(trust, ledger, login, tool) {
  const p = ledger.passes.find((p) => p.author?.login === login && p.entries.some((e) => e.tool === tool))
  const author = p ? authorFor({ [p.author.id]: login }, login) : authorFor(trust, login)
  return identity(trust, ledger, author)
}

export function submit(trust, ledger, pr, paths, { requireRecorded = false } = {}) {
  assert(ledger.version === 1 && Array.isArray(ledger.passes), 'Unsupported market ledger')
  const user = identity(trust, ledger, pr.user)
  const permanent = trust[user.id] === user.login
  authorize(permanent ? trust : { [user.id]: user.login }, user, paths)
  if (permanent) return { ledger, charged: [], permanent }
  assert(Number.isSafeInteger(pr.number) && pr.number > 0, 'Invalid PR number')
  const next = structuredClone(ledger)
  const existing = mine(next, user)
  const recorded = new Set(existing.flatMap((p) => p.entries.map((e) => e.tool)))
  const tools = [...new Set(paths.map((s) => s.split('/')[3]))]
  const charged = tools.filter((tool) => !recorded.has(tool)).sort()
  if (requireRecorded)
    assert(!charged.length, 'Missing first-submission receipt. Check the quota workflow before merging.')
  // Only the first unrecorded submission can bind a code to this account.
  const proof = requireRecorded ? undefined : proofId(pr.body, user, next)
  const fresh = next.passes.find((p) => p.id === proof && !p.author)
  const active = existing.filter((p) => !p.revoked)
  if (fresh && charged.length) active.unshift(fresh)
  assert(active.length, '请使用投稿 Skill 生成本人投稿证明，或联系维护者')
  for (const tool of charged) {
    assert(
      paths.includes('marketplace/tools/' + user.login + '/' + tool + '/TOOL.md'),
      'New submission needs TOOL.md',
    )
  }
  const remaining = active.reduce((sum, p) => sum + available(p), 0)
  assert(
    remaining >= charged.length,
    '本次需要 ' + charged.length + ' 篇，剩余 ' + remaining + ' 篇。本批未扣额度。',
  )
  for (const tool of charged) {
    const pass = active.find((p) => available(p) > 0)
    pass.author ??= user
    pass.entries.push({ tool, pr: pr.number })
  }
  return { ledger: next, charged, remaining: remaining - charged.length, permanent }
}
