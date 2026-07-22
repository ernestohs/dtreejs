import { ANONYMOUS, Rule } from '../src/rule';

describe('Rule', () => {
  it('evaluates a constant predicate and literal action', () => {
    const rule = new Rule(true, 'success');
    expect(rule.evaluate({})).toEqual({ match: true, result: 'success' });
  });

  it('does not match when the predicate is falsy', () => {
    expect(new Rule(false, 'x').evaluate({})).toEqual({ match: false });
  });

  it('supports a function predicate and a function action', () => {
    const rule = new Rule(
      (data: any) => data.value > 5,
      (data: any) => data.value * 2,
    );
    expect(rule.evaluate({ value: 6 })).toEqual({ match: true, result: 12 });
    expect(rule.evaluate({ value: 4 })).toEqual({ match: false });
  });

  it('delegates to a nested Rule action', () => {
    const rule = new Rule(true, new Rule(true, 'nested'));
    expect(rule.evaluate({}).result).toBe('nested');
  });

  it('passes context to predicates and actions', () => {
    const rule = new Rule(
      (_d: any, ctx: any) => ctx.enabled,
      (_d: any, ctx: any) => ctx.label,
    );
    expect(rule.evaluate({}, { enabled: true, label: 'ok' }).result).toBe('ok');
  });

  describe('sequences', () => {
    it('stops at the first non-continuous match', () => {
      const rule = new Rule(true, [
        new Rule(true, { step: 1 }, true),
        new Rule(true, { step: 2 }, false),
        new Rule(true, { step: 3 }, true),
      ]);
      expect(rule.evaluate({}).result).toEqual({ step: 2 });
    });

    it('skips non-matching rules and continues', () => {
      const rule = new Rule(true, [
        new Rule(false, { step: 1 }, true),
        new Rule(true, { step: 2 }, false),
      ]);
      expect(rule.evaluate({}).result).toEqual({ step: 2 });
    });

    it('feeds a continuous rule result into the next rule', () => {
      const rule = new Rule(true, [
        new Rule(true, (x: number) => x + 10, true),
        new Rule(true, (x: number) => x * 2, true),
      ]);
      expect(rule.evaluate(5).result).toBe(30);
    });

    it('keeps the accumulated result when a trailing rule does not match', () => {
      const rule = new Rule(true, [
        new Rule(true, (x: number) => x + 10, true),
        new Rule(
          (x: number) => x > 100,
          (x: number) => x * 2,
          true,
        ),
      ]);
      // Regression: the trailing non-match used to discard the accumulated 15.
      expect(rule.evaluate(5)).toEqual({ match: true, result: 15 });
    });

    it('returns no match for an empty sequence', () => {
      expect(new Rule(true, []).evaluate({})).toEqual({ match: false });
    });

    it('throws when a sequence contains a non-Rule', () => {
      const rule = new Rule(true, [new Rule(true, 1, true), 'not-a-rule' as any]);
      expect(() => rule.evaluate({})).toThrow(TypeError);
    });
  });

  describe('tracing', () => {
    it('records identified rules but skips anonymous ones', () => {
      const rule = new Rule(true, [new Rule(true, 'r', false, 'child')], false, 'root');
      const result = rule.evaluate({}, null, { trace: true });
      expect(result.trace).toEqual([
        { ruleId: 'root', matched: true },
        { ruleId: 'child', matched: true },
      ]);
    });

    it('omits anonymous rules from the trace', () => {
      const rule = new Rule(true, 'r'); // id defaults to ANONYMOUS
      expect(rule.id).toBe(ANONYMOUS);
      expect(rule.evaluate({}, null, { trace: true }).trace).toEqual([]);
    });

    it('does not attach a trace when the option is off', () => {
      expect(new Rule(true, 'r').evaluate({}).trace).toBeUndefined();
    });
  });
});
