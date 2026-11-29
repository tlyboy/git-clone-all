# git-clone-all

📦 Clone all public repositories of a GitHub user

| Category | Stack         |
| -------- | ------------- |
| Language | TypeScript    |
| CLI      | commander     |
| Build    | tsdown        |
| Lint     | oxlint, oxfmt |

## Install

```sh
npm install -g git-clone-all
```

Or run it without installing:

```sh
npx git-clone-all <username>
```

Requires Node.js 22.13 or later and `git`.

## Usage

```text
Usage: git-clone-all [options] <username>

Git clone all repositories of a GitHub user

Arguments:
  username       GitHub username

Options:
  -V, --version  output the version number
  -H, --https    clone by https (default)
  -S, --ssh      clone by ssh
  -h, --help     display help for command
```

Repositories are cloned into the current directory.

### Rate limit

Unauthenticated GitHub API calls are limited to 60 per hour. Set `GITHUB_TOKEN` to raise the limit:

```sh
GITHUB_TOKEN=<token> git-clone-all <username>
```

### Development

```sh
pnpm install
pnpm build
pnpm lint
pnpm format
pnpm typecheck
```

## License

[MIT](https://opensource.org/licenses/MIT) © tlyboy
