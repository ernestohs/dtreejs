import { DecisionTree } from '../src/decision-tree';
import { ExpressionError } from '../src/errors';
import { evaluate } from '../src/evaluator';

/**
 * These are the exact escape vectors that defeated the original regex-based
 * "safe parser". Every one must be neutralised by construction: the evaluator
 * has no access to ambient scope and cannot invoke anything but registered
 * helpers.
 */
describe('security', () => {
  it('cannot reach process (no ambient globals)', () => {
    expect(() => evaluate('process.exit(1)')).toThrow(ExpressionError);
    const tree = new DecisionTree().build({ cases: [{ result: { func: 'process.exit' } }] });
    expect(() => tree.evaluate({})).toThrow(ExpressionError);
  });

  it('cannot reach globalThis / global', () => {
    expect(() => evaluate('globalThis')).toThrow(/Unknown identifier/);
    expect(() => evaluate('global.something')).toThrow(/Unknown identifier/);
  });

  it('blocks the constructor-chain sandbox escape', () => {
    expect(() => evaluate('x.constructor', { x: {} })).toThrow(/not permitted/);
    // The call form is stopped even earlier: only bare-identifier helper calls exist.
    expect(() => evaluate("x.constructor.constructor('return 1')", { x: {} })).toThrow(
      ExpressionError,
    );
  });

  it('blocks __proto__ and prototype access (no prototype pollution)', () => {
    expect(() => evaluate('x.__proto__', { x: {} })).toThrow(/not permitted/);
    expect(() => evaluate('x.prototype', { x: {} })).toThrow(/not permitted/);
    expect(() => evaluate('x["__proto__"]', { x: {} })).toThrow(/not permitted/);
  });

  it('cannot invoke methods that live on the data', () => {
    // Even though the string has a `toUpperCase` method, expressions may not
    // call arbitrary methods — only registered helpers.
    expect(() => evaluate('name.toUpperCase()', { name: 'abc' })).toThrow(ExpressionError);
  });

  it('does not execute side effects for a blocked payload', () => {
    const spy = jest.fn();
    (global as any).__sideEffect = spy;
    const tree = new DecisionTree().build({
      cases: [{ result: { arguments: 'x', func: 'globalThis.__sideEffect()' } }],
    });
    expect(() => tree.evaluate('x')).toThrow(ExpressionError);
    expect(spy).not.toHaveBeenCalled();
    delete (global as any).__sideEffect;
  });

  it('permits only explicitly registered helpers', () => {
    const tree = new DecisionTree({ helpers: { abs: Math.abs } }).build({
      cases: [{ result: { arguments: 'x', func: 'abs(x)' } }],
    });
    expect(tree.evaluate(-9).result).toBe(9);
  });
});
