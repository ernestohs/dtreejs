/**
 * Continuous pipeline mode — each matched rule's result feeds the next.
 *
 * Run with: npx ts-node examples/pipeline.ts
 */
import { DecisionTree, TreeModel } from '../src';

const pricingPipeline: TreeModel = {
  cases: [
    // Always applies: 10% premium tax.
    { result: { arguments: 'p', func: 'p * 1.10' }, cont: true },
    // Conditional: flat $15 loyalty credit only when the running total > 100.
    {
      func: { arguments: 'p', condition: 'p > 100' },
      result: { arguments: 'p', func: 'p - 15' },
      cont: true,
    },
  ],
};

const engine = new DecisionTree().build(pricingPipeline);

// tslint:disable:no-console
console.log('Continuous pipeline\n===================');
for (const premium of [120, 80]) {
  const { result } = engine.evaluate(premium);
  console.log(`- base $${premium} => $${(result as number).toFixed(2)}`);
}
// base 120 -> 132 (tax) -> 117 (credit); base 80 -> 88 (tax), credit skipped.
