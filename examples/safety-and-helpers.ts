/**
 * The safety model, demonstrated.
 *
 * Expressions run in a sandbox with no access to ambient globals and no ability
 * to call anything but the helpers you explicitly register. The payloads that
 * defeated the original regex "safe parser" are rejected here by construction.
 *
 * Run with: npx ts-node examples/safety-and-helpers.ts
 */
import { DecisionTree } from '../src';

// tslint:disable:no-console

// 1. A safe, useful helper allowlist.
const engine = new DecisionTree({
  helpers: { abs: Math.abs, round: Math.round, max: Math.max },
}).build({
  cases: [{ result: { arguments: 'x', func: 'round(abs(x))' } }],
});
console.log('round(abs(-2.6)) =>', engine.evaluate(-2.6).result); // 3

// 2. Malicious payloads are blocked — no code generation, no globals.
const payloads = [
  { func: 'process.exit' }, // reach a Node global
  { arguments: 'x', func: 'globalThis.fetch()' }, // reach a browser global
  { arguments: 'x', func: 'x.constructor.constructor' }, // sandbox escape
  { arguments: 'x', func: 'x.__proto__' }, // prototype pollution
  { arguments: 'x', func: 'x.toUpperCase()' }, // arbitrary method call
];

console.log('\nBlocked payloads:');
for (const result of payloads) {
  try {
    new DecisionTree().build({ cases: [{ result }] }).evaluate('anything');
    console.log(`  ✗ NOT blocked: ${result.func}`);
  } catch (error) {
    console.log(`  ✓ blocked ${JSON.stringify(result.func)} -> ${(error as Error).message}`);
  }
}
