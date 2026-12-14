// Runs ONLY from the trusted main branch. Never check out, import or execute PR code.
// Read GitHub's list of filenames and write only the fixed, public account ledger.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { owner, repo, ledgerPath } from '../skills/aimlab-submit-tool/scripts/codes.mjs'
import { submit, encodeLedger } from './credits.mjs'

async function github(path, body) {
  const response = await fetch('https://api.github.com/repos/' + repo + '/' + path, {
    headers: {
      Authorization: 'Bearer ' + process.env.GH_TOKEN,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    redirect: 'error',
    method: body ? 'PUT' : 'GET',
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) throw Object.assign(Error('GitHub API ' + response.status), { status: response.status })
  return response.json()
}
async function read(api, path) {
  const { content, sha } = await api('contents/' + path + '?ref=main')
  assert(content && sha, 'Missing main branch configuration')
  return { sha, value: JSON.parse(Buffer.from(content, 'base64').toString()) }
}

export async function record(event, api = github) {
  const pr = event.pull_request
  assert(
    event.repository.full_name === repo && String(event.repository.owner.id) === owner && pr.base.ref === 'main',
    'Unexpected repository or branch',
  )
  assert(Number.isSafeInteger(pr.number) && pr.number > 0 && pr.number === event.number, 'Invalid PR')
  if (String(pr.user.id) === owner) return { owner: true }
  assert(event.sender.id === pr.user.id, 'Only the submitting author can spend their quota')
  const path = 'pulls/' + pr.number
  const paths = []
  let count = 0
  for (let page = 1; page <= 30; page++) {
    const batch = await api(path + '/files?per_page=100&page=' + page)
    count += batch.length
    for (const file of batch) {
      if (file.previous_filename) paths.push(file.previous_filename)
      paths.push(file.filename)
    }
    if (batch.length < 100) break
  }
  const live = await api(path)
  assert(
    live.user.id === pr.user.id &&
      live.user.login === pr.user.login &&
      live.head.sha === pr.head.sha &&
      live.base.ref === 'main',
    'PR changed. Use the latest check.',
  )
  assert(live.changed_files === count, 'Incomplete file list')
  for (let attempt = 0; attempt < 5; attempt++) {
    const [{ value: trust }, { value, sha }] = await Promise.all([
      read(api, 'marketplace/trusted-authors.json'),
      read(api, ledgerPath),
    ])
    const { ledger, charged, remaining, permanent } = submit(trust, value, pr, paths)
    if (!charged.length) return { charged: 0, remaining, permanent }
    try {
      await api('contents/' + ledgerPath, {
        branch: 'main',
        sha,
        content: encodeLedger(ledger),
        message: 'Record ' + charged.length + ' new market submission(s) for PR #' + pr.number,
      })
      return { charged: charged.length, remaining }
    } catch (error) {
      if (error.status !== 409 || attempt === 4) throw error
      // A simultaneous PR or revocation won. Recheck identity, receipts and balance.
      await delay(150 * (attempt + 1))
    }
  }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert(process.env.GITHUB_EVENT_NAME === 'pull_request_target' && process.env.GH_TOKEN)
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH))
  console.log('Market quota', await record(event))
}
