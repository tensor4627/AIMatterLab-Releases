// Build the public site from reviewed documents, using only a released MCP kit.
// No contributor programs are loaded or executed.
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { publishedAuthor } from './credits.mjs'
import { isSlug, fileAllowed } from './policy.mjs'

const root = import.meta.dirname
assert.equal(process.argv.length, 4, 'Usage: node marketplace/build.mjs <MCP kit> <new output folder>')
const kit = resolve(process.argv[2])
const out = resolve(process.argv[3])
assert(!existsSync(out), 'Use a new output directory')
const trust = JSON.parse(readFileSync(join(root, 'trusted-authors.json')))
const ledger = JSON.parse(readFileSync(join(root, '../.github/market-credits.json')))
const ordered = (dir) => readdirSync(dir).sort()
const catalog = []
function directory(path) {
  assert(lstatSync(path).isDirectory(), 'Expected a directory, not a symbolic link')
  return path
}
function bundle(path) {
  let bytes = 0
  const files = []
  let content
  function walk(prefix) {
    for (const name of ordered(directory(join(path, prefix)))) {
      const relative = prefix + name
      const entry = join(path, relative)
      const stat = lstatSync(entry)
      if (stat.isDirectory()) {
        assert(/^(examples|references)(\/|$)/.test(relative) && relative.split('/').length <= 12)
        walk(relative + '/')
        continue
      }
      assert(
        fileAllowed(relative) && stat.isFile() && stat.nlink === 1,
        'Unexpected attachment, link or special file',
      )
      bytes += stat.size
      assert(bytes <= 1048576 && files.length <= 128, 'Reduce document or examples')
      const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(entry)).replaceAll('\r\n', '\n')
      assert(
        !/AIM1-[\w-]{64}|-----BEGIN [^\n]*PRIVATE KEY-----|\x00|(?:gh[pousr]_|github_pat_)\w{20,}/.test(text),
        'Check for non-text content or credentials',
      )
      if (relative === 'TOOL.md') content = text
      else files.push({ path: relative, content: text })
    }
  }
  walk('')
  assert(content, 'Missing TOOL.md')
  return { content, files }
}
const workspace = mkdtempSync(join(tmpdir(), 'aimlab-market-'))
const service = join(kit, 'dist/apps/server/cli.js')
const args = ['--workspace', workspace, '--state-root', join(workspace, 'state')]
const run = (action) =>
  execFileSync(process.execPath, [service, action, ...args], {
    cwd: kit,
    timeout: 40000,
    windowsHide: true,
    encoding: 'utf8',
  })
try {
  run('--start')
  try {
    const client = spawn(process.execPath, [join(kit, 'dist/apps/mcp/cli.js'), '--service', ...args], {
      cwd: kit,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'inherit'],
    })
    const exit = once(client, 'exit')
    const lines = createInterface({ input: client.stdout })[Symbol.asyncIterator]()
    const timeout = setTimeout(() => client.kill(), 90000)
    let seq = 0
    function send(body) {
      client.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...body }) + '\n')
    }
    async function call(method, params) {
      const id = ++seq
      send({ id, method, params })
      const line = await lines.next()
      assert(!line.done, 'MCP closed')
      const reply = JSON.parse(line.value)
      assert.equal(reply.id, id)
      assert(!reply.error && !reply.result.isError, 'MCP rejected ' + (params.name ?? method))
      return reply.result
    }
    const use = async (name, data) => (await call('tools/call', { name, arguments: data })).structuredContent
    try {
      const session = await call('initialize', {
        protocolVersion: '2025-11-25',
        clientInfo: { name: 'market-check', version: '1' },
        capabilities: {},
      })
      send({ method: 'notifications/initialized' })
      const { tools } = await call('tools/list', {})
      assert(!tools.some((t) => t.name.startsWith('job_submit') || t.name === 'ssh_exec'))
      const source = directory(join(root, 'tools'))
      for (const login of ordered(source)) {
        const base = directory(join(source, login))
        for (const id of ordered(base)) {
          assert(isSlug(id), 'Invalid tool ID')
          const author = publishedAuthor(trust, ledger, login, id)
          const data = bundle(directory(join(base, id)))
          const { tool, sha256, warnings } = await use('tool_inspect', data)
          assert.equal(tool.id, id, 'Directory and tool names must agree')
          assert(tool.version && /^[a-zA-Z0-9][\w.+-]{0,63}$/.test(tool.version), 'Provide a version')
          const result = await use('tool_import', data)
          assert.equal(result.status, 'registered')
          const read = await use('tool_read', { toolId: id })
          assert.equal(read.sha256, sha256)
          assert.equal(read.status, 'registered')
          assert.deepEqual(await use('tool_export', { toolId: id }), data)
          const { name, version, description, category, inputs, outputs, params, tests } = tool
          const file = 'bundles/' + id + '-' + sha256 + '.json'
          if (!catalog.length) {
            cpSync(directory(join(root, 'site')), out, { recursive: true })
            mkdirSync(join(out, 'bundles'))
          }
          writeFileSync(join(out, file), JSON.stringify(data, null, 2) + '\n')
          catalog.push({
            id,
            name,
            version,
            description,
            category,
            inputs,
            outputs,
            params,
            author,
            tests: Object.keys(tests ?? {}),
            warnings,
            sha256,
            file,
          })
          console.log('MCP round trip OK', id, sha256)
        }
      }
      assert(catalog.length, 'Empty catalog')
      const jobs = await use('job_list', {})
      assert.equal(jobs.jobs.length, 0)
      const metadata = { mcp: session.serverInfo.version, tools: catalog }
      writeFileSync(join(out, 'catalog.json'), JSON.stringify(metadata, null, 2) + '\n')
    } finally {
      client.stdin.end()
      const [code] = await exit
      clearTimeout(timeout)
      assert.equal(code, 0)
    }
  } finally {
    run('--stop')
  }
} finally {
  rmSync(workspace, { recursive: true, force: true, maxRetries: 6 })
}
