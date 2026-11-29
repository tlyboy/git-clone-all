#!/usr/bin/env node

import { resolve } from 'node:path'
import { styleText } from 'node:util'
import { message } from '@tlyboy/message'
import { Command, InvalidArgumentError } from 'commander'
import { description, name, version } from '../package.json'
import { cloneAll, hasGit, type CloneResult } from './clone'
import { getUserRepos, resolveToken, type Repo } from './github'

interface Options {
  https?: boolean
  ssh?: boolean
  dir: string
  concurrency: number
  forks: boolean
  archived: boolean
  pull?: boolean
}

function parsePositiveInt(value: string): number {
  const n = Number(value)

  if (!Number.isInteger(n) || n < 1) throw new InvalidArgumentError('Must be a positive integer.')

  return n
}

function report({ repo, status, error }: CloneResult): void {
  switch (status) {
    case 'cloned':
      message.success(repo.name)
      break
    case 'pulled':
      message.success(`${repo.name} ${styleText('dim', 'pulled')}`)
      break
    case 'skipped':
      message.info(`${repo.name} ${styleText('dim', 'already exists, skipped')}`)
      break
    case 'failed':
      message.error(`${repo.name}${error ? `\n${styleText('dim', error)}` : ''}`)
      break
  }
}

const program = new Command()

program
  .name(name)
  .description(description)
  .version(version)
  .argument('<username>', 'GitHub user or organization')
  .option('-H, --https', 'clone by https (default)')
  .option('-S, --ssh', 'clone by ssh')
  .option('-d, --dir <dir>', 'directory to clone into', '.')
  .option('-c, --concurrency <n>', 'number of parallel clones', parsePositiveInt, 4)
  .option('--no-forks', 'skip forked repositories')
  .option('--no-archived', 'skip archived repositories')
  .option('-p, --pull', 'pull repositories that already exist instead of skipping them')
  .action(async (username: string, options: Options) => {
    if (!hasGit()) {
      message.error('git is not installed or not in PATH')
      process.exit(1)
    }

    let repos: Repo[]

    try {
      repos = await getUserRepos(username, resolveToken())
    } catch (error) {
      message.error((error as Error).message)
      process.exit(1)
    }

    repos = repos.filter(
      (repo) => (options.forks || !repo.fork) && (options.archived || !repo.archived),
    )

    if (!repos.length) {
      message.warning(`No repositories to clone for ${username}`)
      return
    }

    const dir = resolve(options.dir)

    message.info(`${repos.length} repositories → ${dir}`)

    const results = await cloneAll(repos, {
      dir,
      ssh: options.ssh,
      pull: options.pull,
      concurrency: options.concurrency,
      onResult: report,
    })

    const count = (status: CloneResult['status']) =>
      results.filter((r) => r.status === status).length
    const summary = [
      `${count('cloned')} cloned`,
      count('pulled') && `${count('pulled')} pulled`,
      count('skipped') && `${count('skipped')} skipped`,
      count('failed') && `${count('failed')} failed`,
    ]
      .filter(Boolean)
      .join(', ')

    if (count('failed')) {
      message.warning(summary)
      process.exitCode = 1
    } else {
      message.success(summary)
    }
  })

await program.parseAsync()
