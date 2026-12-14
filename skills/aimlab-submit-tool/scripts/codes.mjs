// Node.js 24. Do not put a private code in arguments, Git, or a PR.
// Only proof of possession, bound to the GitHub account, goes into the PR.
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
export const repo = 'tensor4627/AIMatterLab-Releases'
export const owner = '149219484'
export const ledgerPath = '.github/market-credits.json'
const digest = (key) => createHash('sha256').update(key).digest('hex').slice(0, 24)
const message = (user) => Buffer.from(JSON.stringify(['aimlab-market-v1', repo, String(user.id), user.login]))
function publicInfo(key) {
  const encoded = key.export({ format: 'jwk' }).x
  return { id: digest(encoded), key: encoded }
}

export function newPass() {
  const limit = 5
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const code = 'AIM1-' + privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64url')
  return { code, pass: { ...publicInfo(publicKey), limit, entries: [] } }
}
export function proofFor(code, user) {
  if (!/^AIM1-[A-Za-z0-9_-]{64}$/.test(code)) throw Error('请检查投稿码格式')
  try {
    const privateKey = createPrivateKey({
      key: Buffer.from(code.slice(5), 'base64url'),
      type: 'pkcs8',
      format: 'der',
    })
    if (privateKey.asymmetricKeyType !== 'ed25519') throw Error()
    const { id } = publicInfo(createPublicKey(privateKey))
    return (
      '<!-- aimlab-proof:v1:' + id + ':' + sign(null, message(user), privateKey).toString('base64url') + ' -->'
    )
  } catch {
    throw Error('投稿码无效')
  }
}
export function proofId(body, user, ledger) {
  if (/AIM1-[\w-]{64}/.test(body)) throw Error('请立即联系维护者停用已公开的原码，仅允许提交证明')
  const matches = Array.from((body ?? '').matchAll(/<!-- aimlab-proof:v1:([0-9a-f]{24}):([\w-]{86}) -->/g))
  if (!matches.length) return
  if (matches.length !== 1) throw Error('每次只绑定一个新码')
  const [, id, sig] = matches[0]
  const p = ledger.passes.find((row) => row.id === id)
  if (!p || p.revoked || digest(p.key) !== id) throw Error('投稿码不存在或已停用')
  const pub = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: p.key }, format: 'jwk' })
  if (!verify(null, message(user), pub, Buffer.from(sig, 'base64url'))) throw Error('投稿证明与 GitHub 账号不符')
  if (p.author && (p.author.id !== String(user.id) || p.author.login !== user.login))
    throw Error('该码已绑定其他账号')
  return id
}
export function mine(ledger, user) {
  return ledger.passes.filter((p) => p.author?.id === String(user.id) && p.author.login === user.login)
}
export function available(pass) {
  return pass.revoked ? 0 : pass.limit - pass.entries.length
}
export function gh(path, body) {
  const args = ['api', '--hostname', 'github.com', path]
  if (body) args.push('--method', 'PUT', '--input', '-')
  const output = execFileSync('gh', args, {
    input: body ? JSON.stringify(body) : undefined,
    encoding: 'utf8',
    timeout: 25000,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  })
  return JSON.parse(output)
}
export const getFile = (path) => {
  const data = gh('repos/' + repo + '/contents/' + path + '?ref=main')
  return { sha: data.sha, value: JSON.parse(Buffer.from(data.content, 'base64').toString()) }
}
export function report(pass) {
  return {
    id: pass.id,
    author: pass.author?.login ?? null,
    limit: pass.limit,
    used: pass.entries.length,
    remaining: available(pass),
    revoked: !!pass.revoked,
  }
}

function run() {
  const [action, file, extra] = process.argv.slice(2)
  if (/^AIM1-/.test(file ?? '')) throw Error('参数只接受文件路径，请勿把投稿码写入命令行')
  if (!['status', 'prove'].includes(action) || extra || (action === 'status') === !!file)
    throw Error('node codes.mjs status | prove <投稿码文件路径>')
  const { id, login } = gh('user')
  const user = { id, login }
  const ledger = getFile(ledgerPath).value
  const active = mine(ledger, user)
  if (action === 'status') {
    const trusted = getFile('marketplace/trusted-authors.json').value[String(id)] === login
    console.log(
      JSON.stringify(
        {
          login,
          id,
          trusted,
          remaining: trusted ? null : active.reduce((a, p) => a + available(p), 0),
          passes: active.map(report),
          tools: active.flatMap((p) => p.entries.map((e) => e.tool)),
        },
        null,
        2,
      ),
    )
    return
  }
  const stat = lstatSync(file)
  if (!stat.isFile() || stat.size > 256) throw Error('请指定只含一个投稿码的本地文本文件')
  const proof = proofFor(readFileSync(file, 'utf8').trim(), user)
  const fingerprint = proofId(proof, user, ledger)
  const pass = ledger.passes.find((p) => p.id === fingerprint)
  console.error('GitHub @' + login + ' · 本码剩余 ' + available(pass) + ' 篇。请仅在本人投稿 PR 中附上以下证明。')
  console.log(proof)
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    run()
  } catch (error) {
    console.error(error.code === 'ENOENT' ? '请检查文件路径和 GitHub CLI 是否可用' : error.message)
    process.exitCode = 1
  }
}
