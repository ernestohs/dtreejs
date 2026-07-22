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

`commitlint` validates messages on commit, and releases/changelogs are generated
with `standard-version`.

## Reporting security issues

If you believe you've found a way to escape the expression sandbox, please email
the maintainer directly rather than opening a public issue.
