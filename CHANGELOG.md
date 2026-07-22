# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2018

A ground-up rewrite in TypeScript. The headline change is that rule expressions
are no longer compiled with `new Function` — they are parsed to an AST and
interpreted in a sandbox.

### Added

- **Safe expression evaluator** (lexer → parser → tree-walking interpreter) with
  no `eval`/`new Function` and no access to ambient globals.
- **Helper allowlist** (`new DecisionTree({ helpers })`) — the only way for an
  expression to call a function.
- TypeScript sources and shipped `.d.ts` type definitions.
- Dual CommonJS + ES module builds plus a UMD bundle (and a minified UMD for CDNs).
- Micro-benchmark, TypeDoc API docs, and runnable TypeScript examples.

### Fixed

- **RCE / sandbox escape.** The regex-based "safe parser" could be bypassed
  (e.g. `func: "process.exit"`); code generation has been removed entirely.
- **`build()` mutated the caller's model** by sorting `cases` in place. Ordering
  now happens on a copy.
- **Continuous pipelines discarded the accumulated result** when a trailing rule
  did not match. The running value is now preserved.
- **Priority ties were not guaranteed stable.** Ordering now uses an explicit
  index tie-break.
- **Tracing** now works through the documented `options` argument, and the
  example passes it in the correct position.

### Changed

- Rule expressions must use the supported expression grammar; arbitrary
  JavaScript is no longer accepted. See the migration guide in the README.

### Removed

- The Grunt/JSHint/Bower toolchain and the legacy hand-rolled UMD source file.

## [1.1.0] - 2015

- Last release of the original `new Function`-based engine.
