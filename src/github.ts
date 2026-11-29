import { spawnSync } from 'node:child_process'

export interface Repo {
  name: string
  clone_url: string
  ssh_url: string
  fork: boolean
  archived: boolean
}

const PER_PAGE = 100

/** `GITHUB_TOKEN`, then `GH_TOKEN`, then the GitHub CLI's login, if any. */
export function resolveToken(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const token = env.GITHUB_TOKEN || env.GH_TOKEN

  if (token) return token

  const gh = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' })

  return gh.status === 0 ? gh.stdout.trim() || undefined : undefined
}

export async function getUserRepos(username: string, token?: string): Promise<Repo[]> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }

  if (token) headers.Authorization = `Bearer ${token}`

  const repos: Repo[] = []

  for (let page = 1; ; page++) {
    const url = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=${PER_PAGE}&page=${page}`
    const res = await fetch(url, { headers })

    if (res.status === 404) throw new Error(`User ${username} not found`)
    if (res.status === 403 || res.status === 429)
      throw new Error('GitHub API rate limit exceeded, set GITHUB_TOKEN or log in with gh')
    if (!res.ok) throw new Error(`GitHub API responded ${res.status}`)

    const batch = (await res.json()) as Repo[]

    repos.push(...batch)

    if (batch.length < PER_PAGE) return repos
  }
}
