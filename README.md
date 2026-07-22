# dtreejs

[![CI](https://github.com/ernestohs/dtreejs/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/ernestohs/dtreejs/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/ernestohs/dtreejs/badge.svg?branch=master)](https://coveralls.io/github/ernestohs/dtreejs?branch=master)
[![npm version](https://img.shields.io/npm/v/dtreejs.svg)](https://www.npmjs.com/package/dtreejs)
[![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-blue.svg)](https://www.typescriptlang.org/)
[![minified size](https://img.shields.io/badge/min-~11kB-brightgreen.svg)](https://unpkg.com/dtreejs/dist/dtreejs.umd.min.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

> A lightweight, **dependency-free** decision-tree and rule engine that compiles
> declarative JSON rules into a **safe, sandboxed expression evaluator**.

`dtreejs` lets you move business logic — pricing, risk, tax, eligibility — out of
application code and into serializable JSON that you can store in a database and
change at runtime. Unlike the classic "just `eval` the string" approach, rule
expressions here are **parsed to an AST and interpreted**: there is no
`eval`, no `new Function`, and no access to ambient globals.

---

## Highlights

- 🔒 **Safe by construction.** Expressions run in a sandbox with no globals and
  no arbitrary function calls — only the helpers you explicitly allow. See
  [Security model](#security-model).
- 🧩 **Written in TypeScript.** Ships hand-written type definitions and full
  IntelliSense.
- 🪶 **Zero runtime dependencies.** ~11 kB minified UMD.
- 📦 **Universal packaging.** CommonJS, ES modules (tree-shakeable), and a UMD
  build for the browser / AMD / a `<script>` tag.
- 🌲 **Decision-tree mode.** Evaluate rules by priority and stop at the first match.
- ⛓️ **Continuous pipeline mode.** Cascade a value through a chain of rules.
- 🧾 **Audit tracing.** Ask for a per-rule trail of what matched and why.

---

## Installation

```bash
npm install dtreejs
```

```ts
// ES modules / TypeScript
import { DecisionTree } from 'dtreejs';

// CommonJS
const { DecisionTree } = require('dtreejs');
```

```html
<!-- Browser (UMD global `dtreejs`) -->
<script src="https://unpkg.com/dtreejs/dist/dtreejs.umd.min.js"></script>
```

---

## Quick start

```ts
import { DecisionTree } from 'dtreejs';

const engine = new DecisionTree().build({
  cases: [
    {
      func: { arguments: 'customer', condition: 'customer.age < 25' },
      result: { arguments: 'customer', func: 'customer.basePremium * 1.5' },
    },
    {
      func: { arguments: 'customer', condition: 'customer.age >= 25 && customer.accidents === 0' },
      result: { arguments: 'customer', func: 'customer.basePremium * 0.9' },
    },
    // Default rule (no predicate → always matches).
    { result: { arguments: 'customer', func: 'customer.basePremium' } },
  ],
});

engine.evaluate({ age: 20, accidents: 0, basePremium: 100 }); // { match: true, result: 150 }
engine.evaluate({ age: 40, accidents: 0, basePremium: 100 }); // { match: true, result: 90 }
```

Runnable versions of every snippet live in [`examples/`](./examples).

---

## Core concepts

### The rule model

A model is a plain object (or JSON string) with a `cases` array. Each case is a
rule:

| Field      | Type                          | Meaning                                                                 |
| ---------- | ----------------------------- | ----------------------------------------------------------------------- |
| `func`     | `{ arguments, condition }`    | Optional predicate expression. Omit to always match.                    |
| `result`   | expression \| sub-tree \| any | Action on match: an expression, a nested `{ cases }` tree, or a literal. |
| `cont`     | `boolean`                     | Continuous/pipeline mode — feed the result into the next rule.          |
| `priority` | `number`                      | Higher priority rules evaluate first (stable for ties). Default `0`.    |
| `id`       | `string`                      | Stable identifier surfaced in traces.                                   |

`arguments` is a comma-separated list of names bound positionally to
`evaluate(data, context)` — so `arguments: 'customer, ctx'` makes `customer` the
first argument and `ctx` the second.

### Decision-tree vs. continuous mode

- **Decision tree (default):** rules are ordered by priority; the first match
  wins and evaluation stops.
- **Continuous pipeline (`cont: true`):** a matched rule's result becomes the
  next rule's input. Non-matching rules are skipped without disturbing the
  accumulated value.

```ts
const pipeline = new DecisionTree().build({
  cases: [
    { result: { arguments: 'p', func: 'p * 1.10' }, cont: true }, // +10% tax
    {
      func: { arguments: 'p', condition: 'p > 100' },
      result: { arguments: 'p', func: 'p - 15' }, // loyalty credit
      cont: true,
    },
  ],
});

pipeline.evaluate(120).result; // 117  (120 → 132 → 117)
pipeline.evaluate(80).result; //  88  (80 → 88, credit skipped)
```

### Nested sub-trees

A rule's `result` can be another `{ cases }` tree, evaluated only when the parent
matches — perfect for grouping without repeating conditions.

```ts
new DecisionTree().build({
  cases: [
    {
      func: { arguments: 'o', condition: "o.country === 'US'" },
      result: {
        cases: [
          { func: { arguments: 'o', condition: "o.state === 'CA'" }, result: { arguments: 'o', func: 'o.amount * 0.0725' } },
          { result: { arguments: 'o', func: '0' } },
        ],
      },
    },
  ],
});
```

---

## The expression language

Expressions are a small, safe subset of JavaScript:

- **Literals:** numbers, strings, `true`, `false`, `null`
- **Member access:** `a.b`, `a["b"]`, `a.b.c`
- **Arithmetic:** `+ - * / %`
- **Comparison:** `< <= > >= == != === !==`
- **Logical:** `&& || !` (short-circuiting)
- **Ternary:** `cond ? a : b`
- **Helper calls:** `abs(x)` — only for functions you register (see below)

There is deliberately **no** assignment, no statements, no arbitrary method calls,
and no way to reach a global.

### Helpers

Need a function inside an expression? Register it explicitly:

```ts
const engine = new DecisionTree({
  helpers: { abs: Math.abs, round: Math.round, max: Math.max },
}).build({
  cases: [{ result: { arguments: 'x', func: 'round(abs(x))' } }],
});

engine.evaluate(-2.6).result; // 3
```

---

## Security model

The original `dtreejs` compiled rule strings with `new Function`, which made any
externally-sourced rule a remote-code-execution vector. **This version removes
code generation entirely.** Every expression is parsed to an AST and interpreted
against a locked-down scope:

- Identifiers resolve **only** to declared arguments — `process`, `global`,
  `globalThis`, `require`, etc. are simply not in scope.
- Member access to `constructor`, `prototype`, and `__proto__` is blocked,
  severing the classic `x.constructor.constructor('…')()` escape and prototype
  pollution.
- The only callable functions are the **helpers you register**. Method calls on
  data (`x.toUpperCase()`) are rejected.

```ts
// Every one of these throws instead of executing:
new DecisionTree().build({ cases: [{ result: { func: 'process.exit' } }] }).evaluate({});
new DecisionTree().build({ cases: [{ result: { arguments: 'x', func: 'x.constructor.constructor' } }] }).evaluate({});
```

> ⚠️ The engine sandboxes the **expression language**. As always, treat the rule
> _authors_ as a trust boundary and validate the shape of models you load.

---

## API

### `new DecisionTree(options?)`

- `options.helpers` — a map of `name → function` callable from expressions.

#### `.build(model): Rule`

Compiles a `TreeModel` (object or JSON string) into a root `Rule`. Pure — the
input model is never mutated.

### `rule.evaluate(data, context?, options?): EvaluateResult`

- `data` — the primary value under evaluation.
- `context` — optional side-channel bound as the second expression argument.
- `options.trace` — set `true` to collect an audit trail.

Returns `{ match: boolean, result?: any, trace?: Array<{ ruleId, matched }> }`.

```ts
const outcome = engine.evaluate(applicant, null, { trace: true });
// outcome.trace → [{ ruleId: 'CREDIT_CHECK', matched: false }, …]
```

### Low-level building blocks

`compileExpression(source, argNames?, helpers?)`, `evaluateExpression(source, scope?, helpers?)`,
`parse(source)`, and `tokenize(source)` are exported for advanced use and tooling.

---

## Migrating from 1.x

- **Rules no longer accept arbitrary JavaScript.** Conditions/actions must fit
  the [expression language](#the-expression-language). Replace ad-hoc function
  calls with registered [helpers](#helpers).
- **The implicit `func: "someFn"` (no `arguments`) call form was removed** — it
  was the RCE vector. Use `{ arguments: 'x', func: 'someFn(x)' }` with a helper.
- **`trace` must be passed as the third argument** (`evaluate(data, context, { trace: true })`).
- The `Rule` / `DecisionTree` API and the `cases` model are otherwise unchanged;
  `Case` and `dtree` remain as deprecated aliases.

---

## Development

```bash
npm install
npm test            # jest + coverage
npm run lint        # tslint
npm run typecheck   # tsc --noEmit
npm run build       # rollup → dist (cjs, esm, umd, min) + .d.ts
npm run docs        # typedoc → docs/
npm run benchmark   # micro-benchmark
```

## License

[MIT](./LICENSE) © Ernesto Herrera Salinas
