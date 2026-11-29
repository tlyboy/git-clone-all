# git-clone-all

📦 克隆某个 GitHub 用户的全部公开仓库

| 类别 | 技术栈        |
| ---- | ------------- |
| 语言 | TypeScript    |
| CLI  | commander     |
| 构建 | tsdown        |
| 规范 | oxlint、oxfmt |

## 安装

```sh
npm install -g git-clone-all
```

也可以不安装直接运行：

```sh
npx git-clone-all <username>
```

需要 Node.js 22.13 及以上版本，以及 `git`。

## 使用说明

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

仓库会克隆到当前目录。

### 频率限制

未认证的 GitHub API 每小时限 60 次请求，设置 `GITHUB_TOKEN` 可提高上限：

```sh
GITHUB_TOKEN=<token> git-clone-all <username>
```

### 开发

```sh
pnpm install
pnpm build
pnpm lint
pnpm format
pnpm typecheck
```

## 使用许可

[MIT](https://opensource.org/licenses/MIT) © tlyboy
