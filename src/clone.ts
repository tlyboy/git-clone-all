import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Repo } from './github'

export type Status = 'cloned' | 'pulled' | 'skipped' | 'failed'

export interface CloneOptions {
  dir: string
  ssh?: boolean
  pull?: boolean
  concurrency?: number
  onResult?: (result: CloneResult) => void
}

export interface CloneResult {
  repo: Repo
  status: Status
  error?: string
}

export function hasGit(): boolean {
  return spawnSync('git', ['--version']).status === 0
}

function git(args: string[]): Promise<string | undefined> {
  return new Promise((resolve) => {
    const child = spawn('git', args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''

    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk))
    child.on('error', (error) => resolve(error.message))
    child.on('close', (code) => resolve(code === 0 ? undefined : stderr.trim() || `exit ${code}`))
  })
}

async function cloneOne(repo: Repo, options: CloneOptions): Promise<CloneResult> {
  const target = join(options.dir, repo.name)

  if (existsSync(target)) {
    if (!options.pull) return { repo, status: 'skipped' }

    const error = await git(['-C', target, 'pull', '--ff-only', '--quiet'])

    return error ? { repo, status: 'failed', error } : { repo, status: 'pulled' }
  }

  const url = options.ssh ? repo.ssh_url : repo.clone_url
  const error = await git(['clone', '--quiet', url, target])

  return error ? { repo, status: 'failed', error } : { repo, status: 'cloned' }
}

/** Clone repositories with a fixed number of workers, keeping the input order in the result. */
export async function cloneAll(repos: Repo[], options: CloneOptions): Promise<CloneResult[]> {
  const results: CloneResult[] = Array.from({ length: repos.length })
  const workers = Math.max(1, Math.min(options.concurrency ?? 4, repos.length))
  let next = 0

  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (next < repos.length) {
        const index = next++
        const result = await cloneOne(repos[index]!, options)

        results[index] = result
        options.onResult?.(result)
      }
    }),
  )

  return results
}
