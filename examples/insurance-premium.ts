/**
 * Insurance premium calculator — decision-tree mode.
 *
 * The engine stops at the first matching rule. Priority lets a fraud check jump
 * the queue regardless of its declared position.
 *
 * Run with: npm run example  (or: npx ts-node examples/insurance-premium.ts)
 */
import { DecisionTree, TreeModel } from '../src';

interface Customer {
  name: string;
  age: number;
  accidents: number;
  basePremium: number;
}

// In production this JSON would be loaded from a database or a rules API.
const premiumRules: TreeModel = {
  cases: [
    {
      id: 'FRAUD_CHECK',
      priority: 9999, // evaluated first, wherever it sits in the array
      func: { arguments: 'c', condition: 'c.accidents >= 3' },
      result: { arguments: 'c', func: '999999' },
    },
    {
      id: 'HIGH_RISK',
      func: { arguments: 'c', condition: 'c.age < 21 && c.accidents > 0' },
      result: { arguments: 'c', func: 'c.basePremium * 2.5' },
    },
    {
      id: 'YOUNG_DRIVER',
      func: { arguments: 'c', condition: 'c.age < 25' },
      result: { arguments: 'c', func: 'c.basePremium * 1.5' },
    },
    {
      id: 'SENIOR',
      func: { arguments: 'c', condition: 'c.age >= 65' },
      result: { arguments: 'c', func: 'c.basePremium * 1.3' },
    },
    {
      id: 'SAFE_DRIVER',
      func: { arguments: 'c', condition: 'c.age >= 25 && c.accidents === 0' },
      result: { arguments: 'c', func: 'c.basePremium * 0.9' },
    },
    { id: 'STANDARD', result: { arguments: 'c', func: 'c.basePremium' } },
  ],
};

const engine = new DecisionTree().build(premiumRules);

const customers: Customer[] = [
  { name: 'John (19, 1 accident)', age: 19, accidents: 1, basePremium: 100 },
  { name: 'Sarah (24, safe)', age: 24, accidents: 0, basePremium: 100 },
  { name: 'Emma (40, safe)', age: 40, accidents: 0, basePremium: 100 },
  { name: 'Robert (72, safe)', age: 72, accidents: 0, basePremium: 100 },
  { name: 'Victor (fraud, 4 accidents)', age: 30, accidents: 4, basePremium: 100 },
];

// tslint:disable:no-console
console.log('Insurance premium evaluation\n============================');
for (const customer of customers) {
  const { result } = engine.evaluate(customer);
  console.log(`- ${customer.name.padEnd(28)} => $${result}`);
}
