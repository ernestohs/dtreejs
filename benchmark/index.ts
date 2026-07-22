/**
 * A tiny, dependency-free micro-benchmark for the two hot paths: compiling a
 * model into rules, and evaluating a compiled tree.
 *
 * Run with: npm run benchmark
 */
import { DecisionTree, TreeModel } from '../src';

const model: TreeModel = {
  cases: [
    { func: { arguments: 'x', condition: 'x > 10' }, result: { arguments: 'x', func: "'high'" } },
    { func: { arguments: 'x', condition: 'x <= 10' }, result: { arguments: 'x', func: "'low'" } },
  ],
};

function bench(label: string, iterations: number, fn: () => void): void {
  fn(); // warm up
  const start = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    fn();
  }
  const nanos = Number(process.hrtime.bigint() - start);
  const opsPerSec = Math.round((iterations / nanos) * 1e9);
  // tslint:disable-next-line:no-console
  console.log(`${label.padEnd(28)} ${opsPerSec.toLocaleString()} ops/sec`);
}

const engine = new DecisionTree().build(model);

// tslint:disable-next-line:no-console
console.log('dtreejs micro-benchmark\n=======================');
bench('DecisionTree#build', 100000, () => {
  new DecisionTree().build(model);
});
bench('Rule#evaluate (match high)', 1000000, () => {
  engine.evaluate(15);
});
bench('Rule#evaluate (match low)', 1000000, () => {
  engine.evaluate(5);
});
