import { ExpressionError } from '../src/errors';
import { compileExpression, evaluate, parseArgumentNames } from '../src/evaluator';

describe('evaluator', () => {
  describe('parseArgumentNames', () => {
    it('splits and trims, dropping empties', () => {
      expect(parseArgumentNames('a, b ,c')).toEqual(['a', 'b', 'c']);
      expect(parseArgumentNames('')).toEqual([]);
      expect(parseArgumentNames(undefined)).toEqual([]);
    });
  });

  describe('arithmetic and logic', () => {
    const cases: Array<[string, any]> = [
      ['1 + 2 * 3', 7],
      ['(1 + 2) * 3', 9],
      ['10 % 3', 1],
      ['8 / 2', 4],
      ['-5', -5],
      ['+"5"', 5],
      ['3 <= 3', true],
      ['4 >= 5', false],
      ['1 != 2', true],
      ['1 !== 1', false],
      ['!false', true],
      ['2 > 1 && 3 > 2', true],
      ['1 > 2 || 5 === 5', true],
      ["'a' + 'b'", 'ab'],
      ['1 == "1"', true],
      ['1 === "1"', false],
      ['true ? 10 : 20', 10],
      ['false ? 10 : 20', 20],
    ];
    cases.forEach(([expr, expected]) => {
      it(`evaluates ${expr} => ${JSON.stringify(expected)}`, () => {
        expect(evaluate(expr)).toEqual(expected);
      });
    });
  });

  describe('member access', () => {
    it('reads nested and computed properties', () => {
      expect(evaluate('user.profile.age', { user: { profile: { age: 30 } } })).toBe(30);
      expect(evaluate('items[1]', { items: ['a', 'b', 'c'] })).toBe('b');
      expect(evaluate('obj[key]', { obj: { hello: 'world' }, key: 'hello' })).toBe('world');
    });

    it('short-circuits logical AND to avoid dereferencing null', () => {
      expect(evaluate('u && u.name', { u: null })).toBe(null);
    });
  });

  describe('helpers', () => {
    it('invokes only registered helper functions', () => {
      expect(evaluate('max(a, b)', { a: 3, b: 7 }, { max: Math.max })).toBe(7);
    });

    it('nests helper calls', () => {
      expect(evaluate('round(abs(x))', { x: -2.6 }, { abs: Math.abs, round: Math.round })).toBe(3);
    });
  });

  describe('compileExpression', () => {
    it('compiles once and binds positional arguments on each call', () => {
      const fn = compileExpression('a.value + b', ['a', 'b']);
      expect(fn({ value: 10 }, 5)).toBe(15);
      expect(fn({ value: 1 }, 1)).toBe(2);
    });
  });

  describe('errors', () => {
    it('throws for unknown identifiers', () => {
      expect(() => evaluate('missing')).toThrow(ExpressionError);
    });

    it('throws when reading a property of null/undefined', () => {
      expect(() => evaluate('a.b', { a: null })).toThrow(/Cannot read property/);
    });

    it('throws when calling an unregistered function', () => {
      expect(() => evaluate('nope(1)', {})).toThrow(/not a registered helper/);
    });
  });
});
