/**
 * Audit tracing — pass `{ trace: true }` as the THIRD argument (options), not
 * the second (which is the context side-channel). This is the fix for the
 * long-standing footgun where the trace silently came back undefined.
 *
 * Run with: npx ts-node examples/audit-trace.ts
 */
import { DecisionTree, TreeModel } from '../src';

const loanRules: TreeModel = {
  cases: [
    {
      id: 'CREDIT_CHECK',
      func: { arguments: 'a', condition: 'a.creditScore < 600' },
      result: { arguments: 'a', func: "'DENIED: poor credit'" },
    },
    {
      id: 'INCOME_CHECK',
      func: { arguments: 'a', condition: 'a.income < 30000' },
      result: { arguments: 'a', func: "'DENIED: insufficient income'" },
    },
    { id: 'DEFAULT_APPROVAL', result: { arguments: 'a', func: "'APPROVED'" } },
  ],
};

const engine = new DecisionTree().build(loanRules);

// tslint:disable:no-console
for (const applicant of [
  { name: 'Bob', creditScore: 550, income: 40000 },
  { name: 'Alice', creditScore: 750, income: 60000 },
]) {
  const outcome = engine.evaluate(applicant, null, { trace: true });
  console.log(`\n${applicant.name}: ${outcome.result}`);
  console.log('  trace:', JSON.stringify(outcome.trace));
}
