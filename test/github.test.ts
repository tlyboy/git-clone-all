import { afterEach, describe, expect, it, vi } from 'vitest'
import { getUserRepos, resolveToken, type Repo } from '../src/github'

const repo = (name: string): Repo => ({
  name,
  clone_url: `https://github.com/u/${name}.git`,
  ssh_url: `git@github.com:u/${name}.git`,
  fork: false,
  archived: false,
})

function mockFetch(pages: Repo[][] | number) {
  const fetch = vi.fn(async (url: string) => {
    if (typeof pages === 'number') return new Response('{}', { status: pages })

    const page = Number(new URL(url).searchParams.get('page'))

    return Response.json(pages[page - 1] ?? [])
  })

  vi.stubGlobal('fetch', fetch)

  return fetch
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getUserRepos', () => {
  it('follows pages until a short page', async () => {
    const full = Array.from({ length: 100 }, (_, i) => repo(`r${i}`))
    const fetch = mockFetch([full, [repo('last')]])

    const repos = await getUserRepos('u')

    expect(repos).toHaveLength(101)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('sends the token when given', async () => {
    const fetch = mockFetch([[]])

    await getUserRepos('u', 'secret')

    const init = fetch.mock.calls[0]![1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret')
  })

  it('explains 404 and rate limits', async () => {
    mockFetch(404)
    await expect(getUserRepos('nobody')).rejects.toThrow('User nobody not found')

    mockFetch(403)
    await expect(getUserRepos('u')).rejects.toThrow('rate limit')
  })
})

describe('resolveToken', () => {
  it('prefers GITHUB_TOKEN over GH_TOKEN', () => {
    expect(resolveToken({ GITHUB_TOKEN: 'a', GH_TOKEN: 'b' })).toBe('a')
    expect(resolveToken({ GH_TOKEN: 'b' })).toBe('b')
  })
})
