import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cloneAll } from '../src/clone'
import type { Repo } from '../src/github'

let root: string
let out: string

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, {
    cwd,
    stdio: 'ignore',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@example.com',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@example.com',
    },
  })

/** Create a bare repository with one commit and return it as a fake GitHub repo. */
function createRepo(name: string): Repo {
  const work = join(root, `${name}-work`)
  const bare = join(root, `${name}.git`)

  mkdirSync(work)
  git(work, 'init', '-q', '-b', 'main')
  writeFileSync(join(work, 'README.md'), name)
  git(work, 'add', '.')
  git(work, '-c', 'commit.gpgSign=false', 'commit', '-qm', 'init')
  git(root, 'clone', '-q', '--bare', work, bare)

  const url = pathToFileURL(bare).href

  return { name, clone_url: url, ssh_url: url, fork: false, archived: false }
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'gca-src-'))
  out = mkdtempSync(join(tmpdir(), 'gca-out-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
  rmSync(out, { recursive: true, force: true })
})

describe('cloneAll', () => {
  it('clones every repository in parallel and keeps the order', async () => {
    const repos = ['a', 'b', 'c'].map(createRepo)
    const seen: string[] = []

    const results = await cloneAll(repos, {
      dir: out,
      concurrency: 2,
      onResult: (r) => seen.push(r.repo.name),
    })

    expect(results.map((r) => [r.repo.name, r.status])).toEqual([
      ['a', 'cloned'],
      ['b', 'cloned'],
      ['c', 'cloned'],
    ])
    expect(seen.toSorted()).toEqual(['a', 'b', 'c'])
    expect(readFileSync(join(out, 'b', 'README.md'), 'utf8')).toBe('b')
  })

  it('skips existing directories, or pulls them with pull', async () => {
    const repo = createRepo('a')

    await cloneAll([repo], { dir: out })
    expect((await cloneAll([repo], { dir: out }))[0]!.status).toBe('skipped')
    expect((await cloneAll([repo], { dir: out, pull: true }))[0]!.status).toBe('pulled')
  })

  it('reports failures with the git error and keeps going', async () => {
    const good = createRepo('good')
    const bad: Repo = {
      ...good,
      name: 'bad',
      clone_url: pathToFileURL(join(root, 'missing.git')).href,
    }

    const results = await cloneAll([bad, good], { dir: out })

    expect(results[0]!.status).toBe('failed')
    expect(results[0]!.error).toBeTruthy()
    expect(results[1]!.status).toBe('cloned')
    expect(existsSync(join(out, 'good'))).toBe(true)
  })
})
