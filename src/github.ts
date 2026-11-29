export interface Repo {
  name: string
  clone_url: string
  ssh_url: string
}

const PER_PAGE = 100

async function request<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  const token = process.env.GITHUB_TOKEN

  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`https://api.github.com${path}`, { headers })

  if (!res.ok) throw new Error(`GitHub API responded ${res.status}`)

  return (await res.json()) as T
}

export async function getUserRepos(username: string): Promise<Repo[]> {
  const repos: Repo[] = []

  for (let page = 1; ; page++) {
    const batch = await request<Repo[]>(
      `/users/${encodeURIComponent(username)}/repos?per_page=${PER_PAGE}&page=${page}`,
    )

    repos.push(...batch)

    if (batch.length < PER_PAGE) return repos
  }
}
