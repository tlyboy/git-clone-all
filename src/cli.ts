#!/usr/bin/env node

import { spawnSync } from 'node:child_process'
import { styleText } from 'node:util'
import { message } from '@tlyboy/message'
import { Command } from 'commander'
import { description, name, version } from '../package.json'
import { getUserRepos, type Repo } from './github'

const program = new Command()

program
  .name(styleText('cyan', name))
  .description(styleText('green', description))
  .version(styleText('magenta', version))
  .argument('<username>', 'GitHub username')
  .option('-H, --https', 'clone by https (default)')
  .option('-S, --ssh', 'clone by ssh')
  .action(async (username: string, options: { https?: boolean; ssh?: boolean }) => {
    let repos: Repo[]

    try {
      repos = await getUserRepos(username)
    } catch (error) {
      message.error(`Get ${username} repos failed: ${(error as Error).message}`)
      process.exit(1)
    }

    let failed = 0

    for (const repo of repos) {
      const url = options.ssh ? repo.ssh_url : repo.clone_url
      const { status } = spawnSync('git', ['clone', url], { stdio: 'inherit' })

      if (status !== 0) {
        failed++
        message.error(`Clone ${repo.name} failed`)
      }

      console.log()
    }

    if (failed) {
      message.warning(`${repos.length - failed}/${repos.length} repositories cloned`)
      process.exitCode = 1
    } else {
      message.success(`${repos.length} repositories cloned`)
    }
  })

await program.parseAsync()
