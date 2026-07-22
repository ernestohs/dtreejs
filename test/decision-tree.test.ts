import { DecisionTree } from '../src/decision-tree';

describe('DecisionTree', () => {
  it('parses a JSON string model', () => {
    const engine = new DecisionTree().build(
      '{"cases":[{"func":{"arguments":"x","condition":"x > 5"},"result":{"arguments":"x","func":"x * 2"}}]}',
    );
    expect(engine.evaluate(10).result).toBe(20);
  });

  it('returns no match for an empty model', () => {
    expect(new DecisionTree().build({} as any).evaluate(1)).toEqual({ match: false });
  });

  it('treats a missing predicate as always-match', () => {
    const engine = new DecisionTree().build({
      cases: [{ result: { arguments: 'x', func: "'always'" } }],
    });
    expect(engine.evaluate(1).result).toBe('always');
  });

  it('returns a non-expression result verbatim', () => {
    const engine = new DecisionTree().build({ cases: [{ result: { other: 'thing' } }] });
    expect(engine.evaluate(1).result).toEqual({ other: 'thing' });
  });

  it('returns a plain string result verbatim', () => {
    const engine = new DecisionTree().build({ cases: [{ result: 'direct' }] });
    expect(engine.evaluate(1).result).toBe('direct');
  });

  describe('priority ordering', () => {
    it('evaluates higher priority rules first', () => {
      const engine = new DecisionTree().build({
        cases: [
          { id: 'low', priority: 10, result: { arguments: 'x', func: "'low'" } },
          { id: 'high', priority: 100, result: { arguments: 'x', func: "'high'" } },
        ],
      });
      expect(engine.evaluate({}).result).toBe('high');
    });

    it('is stable for equal priorities (declared order wins)', () => {
      const engine = new DecisionTree().build({
        cases: [
          { id: 'first', priority: 10, result: { arguments: 'x', func: "'first'" } },
          { id: 'second', priority: 10, result: { arguments: 'x', func: "'second'" } },
        ],
      });
      expect(engine.evaluate({}).result).toBe('first');
    });

    it('falls back to a lower priority rule when the higher one does not match', () => {
      const engine = new DecisionTree().build({
        cases: [
          {
            priority: 100,
            func: { arguments: 'x', condition: 'x < 0' },
            result: { arguments: 'x', func: "'neg'" },
          },
          {
            priority: 10,
            func: { arguments: 'x', condition: 'x > 0' },
            result: { arguments: 'x', func: "'pos'" },
          },
        ],
      });
      expect(engine.evaluate(5).result).toBe('pos');
    });

    it('does not mutate the caller model when ordering', () => {
      const model = {
        cases: [
          { id: 'a', priority: 1, result: 'a' },
          { id: 'b', priority: 5, result: 'b' },
        ],
      };
      const before = model.cases.map(c => c.id).join(',');
      new DecisionTree().build(model);
      expect(model.cases.map(c => c.id).join(',')).toBe(before);
    });
  });

  describe('nested trees', () => {
    it('recursively evaluates a sub-tree in a rule result', () => {
      const engine = new DecisionTree().build({
        cases: [
          {
            func: { arguments: 'x', condition: 'x > 0' },
            result: { cases: [{ result: { arguments: 'x', func: "'positive'" } }] },
          },
        ],
      });
      expect(engine.evaluate(5).result).toBe('positive');
    });

    it('routes through a two-level geographic tree', () => {
      const engine = new DecisionTree().build({
        cases: [
          {
            func: { arguments: 'o', condition: "o.country === 'US'" },
            result: {
              cases: [
                { func: { arguments: 'o', condition: "o.state === 'CA'" }, result: 'US-CA' },
                { func: { arguments: 'o', condition: "o.state === 'NY'" }, result: 'US-NY' },
                { result: 'US-Other' },
              ],
            },
          },
          { result: 'Global' },
        ],
      });
      expect(engine.evaluate({ country: 'US', state: 'NY' }).result).toBe('US-NY');
      expect(engine.evaluate({ country: 'US', state: 'TX' }).result).toBe('US-Other');
      expect(engine.evaluate({ country: 'FR' }).result).toBe('Global');
    });

    it('inherits helpers into nested sub-trees', () => {
      const engine = new DecisionTree({ helpers: { abs: Math.abs } }).build({
        cases: [{ result: { cases: [{ result: { arguments: 'x', func: 'abs(x)' } }] } }],
      });
      expect(engine.evaluate(-7).result).toBe(7);
    });
  });

  describe('continuous pipelines', () => {
    it('cascades through a chain of continuous rules', () => {
      const engine = new DecisionTree().build({
        cases: [
          { result: { arguments: 'x', func: 'x + 10' }, cont: true },
          { result: { arguments: 'x', func: 'x * 2' }, cont: true },
          { result: { arguments: 'x', func: 'x - 5' }, cont: true },
        ],
      });
      expect(engine.evaluate(5).result).toBe(25);
    });

    it('skips non-matching conditional rules mid-pipeline', () => {
      const engine = new DecisionTree().build({
        cases: [
          { result: { arguments: 'x', func: 'x + 10' }, cont: true },
          {
            func: { arguments: 'x', condition: 'x > 100' },
            result: { arguments: 'x', func: 'x * 2' },
            cont: true,
          },
          { result: { arguments: 'x', func: 'x - 5' }, cont: true },
        ],
      });
      expect(engine.evaluate(5).result).toBe(10);
    });
  });

  it('supports context injection alongside the primary value', () => {
    const engine = new DecisionTree().build({
      cases: [
        {
          func: {
            arguments: 'customer, ctx',
            condition: "ctx.promo === 'HOLIDAY' && customer.loyalty > 2",
          },
          result: { arguments: 'customer', func: 'customer.premium - 50' },
        },
        { result: { arguments: 'customer', func: 'customer.premium' } },
      ],
    });
    const customer = { loyalty: 3, premium: 100 };
    expect(engine.evaluate(customer, { promo: 'HOLIDAY' }).result).toBe(50);
    expect(engine.evaluate(customer, { promo: null }).result).toBe(100);
  });
});
