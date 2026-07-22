# Contributing to dtreejs

Thanks for your interest in improving `dtreejs`! This project aims to be small,
safe, and dependency-free — please keep changes aligned with those goals.

## Getting started

```bash
git clone https://github.com/ernestohs/dtreejs.git
cd dtreejs
npm install
npm test
```

## Development workflow

| Command             | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `npm test`          | Runs the Jest suite with coverage thresholds.       |
| `npm run lint`      | Lints with TSLint (Prettier-compatible config).     |
| `npm run format`    | Formats sources with Prettier.                      |
| `npm run typecheck` | Type-checks without emitting.                       |
| `npm run build`     | Produces the `dist/` bundles and `.d.ts` files.     |

A pre-commit hook (husky + lint-staged) formats and lints staged files
automatically.

## Coding guidelines

- **No runtime dependencies.** The library must stay dependency-free.
- **Never reintroduce `eval` or `new Function`.** The security model depends on
  it. Any code path that can execute a string is a non-starter.
- Keep the parser and evaluator small and auditable.
- New behaviour needs tests. We keep coverage high on purpose.

## Commit messages

We follow [Conventional Commits](https://www.conventionalcommits.org/). Examples:

```
feat(evaluator): support the modulo operator
fix(decision-tree): preserve declared order for equal priorities
docs(readme): clarify the helper allowlist
```

`commitlint` validates messages on commit. The type determines the automatic
version bump described below, so use `feat` for user-visible additions and add
a `BREAKING CHANGE:` footer for anything backwards-incompatible — anything else
(`fix`, `refactor`, `chore`, `docs`, ...) is treated as a patch-level change.

## Branches and releases

| Branch      | Purpose                          | Version format                          |
| ----------- | --------------------------------- | ---------------------------------------- |
| `dev`       | Integration branch for merged PRs | `${major}.${minor}.${patch}-${gitHash}` (preview only, not published) |
| `candidate` | Staging for an upcoming release   | `${major}.${minor}.${patch}-rc${buildCount}` (tagged + GitHub prerelease) |
| `master`    | Shipped releases                  | `${major}.${minor}.${patch}` (tagged, npm-published, GitHub release) |

`major.minor.patch` is never bumped by hand — CI derives it from Conventional
Commits made since the last stable (`vX.Y.Z`) tag: any `BREAKING CHANGE` note
bumps major, else any `feat` commit bumps minor, else patch. Promote a release
by merging `dev` → `candidate` → `master`; each merge re-runs this computation
and moves the version forward through its channel. Release notes on `candidate`
and `master` include the version details and a fresh benchmark run.

## Reporting security issues

If you believe you've found a way to escape the expression sandbox, please email
the maintainer directly rather than opening a public issue.
