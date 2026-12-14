import assert from 'node:assert/strict'

export const isSlug = (id) => /^[a-z0-9][a-z0-9_.-]{0,79}$/.test(id) && !id.endsWith('.')
export const fileAllowed = (path) =>
  path === 'TOOL.md' ||
  (/^(examples|references)\/.+/.test(path) &&
    path
      .split('/')
      .every((part) => part && !part.startsWith('.') && !/[\\:\x00-\x1f]/.test(part) && !/[. ]$/.test(part)) &&
    !/\.(key|pem|pfx|p12|exe|dll|so|zip|tar|gz|db|sqlite|env)$/i.test(path))
export function authorFor(trust, login) {
  assert(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(login))
  const ids = Object.keys(trust).filter((id) => trust[id] === login)
  assert(ids.length === 1 && /^[1-9]\d*$/.test(ids[0]), 'Unknown or ambiguous account')
  return { login, id: ids[0] }
}
export function authorize(trust, actor, paths) {
  const author = authorFor(trust, actor.login)
  assert.equal(String(actor.id), author.id, 'Untrusted GitHub account')
  const prefix = 'marketplace/tools/' + author.login + '/'
  assert(paths.length, 'Empty submission')
  for (const name of paths) {
    assert(name.startsWith(prefix), 'Changes outside contributor folder')
    const [id, ...rest] = name.slice(prefix.length).split('/')
    assert(isSlug(id) && fileAllowed(rest.join('/')), 'Invalid submission path')
  }
}
