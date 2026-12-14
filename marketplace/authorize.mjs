// Runs from the base commit on pull requests. Never use a login claimed in a manual.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { authorize } from './policy.mjs'

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const owner = '149219484'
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
  authorize(trust, pr.user, paths)
  console.log('Authorized submission by GitHub user ID', pr.user.id)
} else {
  console.log('Owner review')
}
