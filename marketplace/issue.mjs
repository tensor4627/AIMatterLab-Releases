// Only the repository owner uses this utility. Nothing secret is written into the checkout.
import assert from 'node:assert/strict'
import { mkdirSync, lstatSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  repo,
  owner,
  newPass,
  report,
  ledgerPath,
  gh,
  getFile,
} from '../skills/aimlab-submit-tool/scripts/codes.mjs'
import { encodeLedger } from './credits.mjs'

export function manage(args, { account, read, write, dir }) {
  assert(String(account.id) === owner && account.login === repo.split('/')[0], '仅限发行仓库所有者')
  const [action, arg] = args
  const usage = 'node marketplace/issue.mjs issue [发码数量] | list | revoke <公开编号>'
  assert(args.length <= 2 && ['issue', 'list', 'revoke'].includes(action), usage)
  const { sha, value } = read()
  const ledger = structuredClone(value)
  assert(ledger.version === 1, 'Unsupported ledger')
  if (action === 'list') {
    assert(arg === undefined, usage)
    return ledger.passes.map(report)
  }
  let message
  let records
  const files = []
  if (action === 'revoke') {
    const pass = ledger.passes.find((p) => p.id === arg)
    assert(pass, '未找到对应的公开编号')
    if (pass.revoked) return [report(pass)]
    pass.revoked = true
    records = [pass]
    message = 'Revoke market code ' + pass.id
  } else {
    const count = Number(arg ?? '1')
    assert(Number.isSafeInteger(count) && count > 0, usage)
    // Refuse an oversized request before generating keys or touching local storage.
    assert(count <= 1000000 / 100, '发码数量超过账本可用空间')
    const batch = Array.from({ length: count }, () => newPass())
    records = batch.map((p) => p.pass)
    ledger.passes.push(...records)
    encodeLedger(ledger)
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    assert(lstatSync(dir).isDirectory(), '请检查本地投稿码目录')
    for (const { code, pass } of batch) {
      const file = join(dir, pass.id + '.txt')
      writeFileSync(file, code + '\n', { mode: 0o600, flag: 'wx' })
      files.push(file)
    }
    message = 'Issue ' + count + ' market submission code(s)'
  }
  try {
    write({ branch: 'main', sha, message, content: encodeLedger(ledger) })
  } catch {
    throw Error(
      '本次操作结果未确认。请先运行 list 按公开编号核对，勿重复发码或分发未确认的文件。' +
        (files.length ? ' 本地文件 ' + files.join(' ') : ''),
    )
  }
  return records.map((pass, i) => ({ ...report(pass), file: files[i] }))
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const result = manage(process.argv.slice(2), {
      account: gh('user'),
      read: () => getFile(ledgerPath),
      write: (body) => gh('repos/' + repo + '/contents/' + ledgerPath, body),
      dir: join(homedir(), '.aimlab-market-codes'),
    })
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
