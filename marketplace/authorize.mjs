// Runs from the base commit on pull requests. Never use a login claimed in a manual.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { submit } from './credits.mjs'
import { owner, ledgerPath } from '../skills/aimlab-submit-tool/scripts/codes.mjs'

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
if (String(event.repository.owner.id) !== owner) throw Error('Wrong repository owner')
let pr = event.pull_request
if (!pr) {
  if (String(event.sender.id) !== owner) throw Error('Only the owner publishes')
  if (process.env.GITHUB_EVENT_NAME === 'push') {
    const merged = JSON.parse(readFileSync(process.argv[2]))
    pr = merged.find((p) => p.merged_at && p.base.ref === 'main' && p.merge_commit_sha === event.after)
  }
}
if (pr && String(pr.user.id) !== owner) {
  const base = git('rev-parse', 'HEAD^1').trim()
  const trust = JSON.parse(git('show', base + ':marketplace/trusted-authors.json'))
  const paths = git('diff', '--name-only', '--no-renames', '-z', base, 'HEAD').split('\0').filter(Boolean)
  const ledger = JSON.parse(git('show', base + ':' + ledgerPath))
  const preview = process.env.GITHUB_EVENT_NAME === 'pull_request'
  const result = submit(trust, ledger, pr, paths, { requireRecorded: !preview })
  // Only project a preview in the read-only job, never publish or push it.
  if (preview && result.charged.length) writeFileSync(ledgerPath, JSON.stringify(result.ledger))
  if (!result.permanent) console.log('Quota preview. Remaining after this submission:', result.remaining)
  console.log('Authorized submission by GitHub user ID', pr.user.id)
} else {
  console.log('Owner review')
}
