import { EvaluateOptions, EvaluateResult, TraceEntry } from './types';

/** Identifier used for rules without an explicit `id`; omitted from traces. */
export const ANONYMOUS = 'Anonymous_Rule';

/** A predicate is either a constant or a compiled, safe function. */
export type Predicate = boolean | ((data: any, context?: any) => any);

/**
 * A rule's action, in resolved (runtime) form:
 *  - a function computes a value from the input,
 *  - a `Rule` delegates to a nested rule/sub-tree,
 *  - a `Rule[]` is evaluated as a sequence (decision tree / pipeline),
 *  - any other value is returned verbatim as a literal result.
 */
export type RuleAction = ((data: any, context?: any) => any) | Rule | Rule[] | any;

/**
 * A compiled rule node. Rules are pure and stateless: `evaluate` never mutates
 * its inputs, so a compiled tree is safe to reuse and share across threads of
 * execution.
 */
export class Rule {
  constructor(
    public predicate: Predicate,
    public action: RuleAction,
    public continuous: boolean = false,
    public id: string = ANONYMOUS,
  ) {}

  /**
   * Evaluate this rule against `data`, optionally threading a `context` object
   * to predicates/actions and collecting an audit `trace`.
   *
   * @param data     Primary value under evaluation.
   * @param context  Optional side-channel passed as the second argument.
   * @param options  Optional flags; set `{ trace: true }` for an audit trail.
   */
  public evaluate(data: any, context?: any, options?: EvaluateOptions): EvaluateResult {
    const trace: TraceEntry[] | undefined = options && options.trace ? [] : undefined;
    const result = this.run(data, context, trace);
    if (trace) {
      result.trace = trace;
    }
    return result;
  }

  /**
   * Internal recursion that threads a single trace array through nested rules,
   * avoiding the fragile "stash state on the options object" pattern.
   * @internal
   */
  public run(data: any, context: any, trace?: TraceEntry[]): EvaluateResult {
    const condition =
      typeof this.predicate === 'function' ? this.predicate(data, context) : this.predicate;

    if (trace && this.id !== ANONYMOUS) {
      trace.push({ ruleId: this.id, matched: !!condition });
    }

    if (!condition) {
      return { match: false };
    }

    const action = this.action;
    if (typeof action === 'function') {
      return { match: true, result: action(data, context) };
    }
    if (action instanceof Rule) {
      return action.run(data, context, trace);
    }
    if (Array.isArray(action)) {
      return Rule.runSequence(action, data, context, trace);
    }
    return { match: true, result: action };
  }

  /**
   * Evaluate an ordered list of rules.
   *
   * A rule that matches and is not continuous terminates evaluation with its
   * result (classic decision-tree behaviour). A matched *continuous* rule feeds
   * its result forward as the next rule's input. Rules that do not match are
   * skipped without disturbing the accumulated value — so a trailing
   * non-matching rule can no longer discard a pipeline's result.
   * @internal
   */
  public static runSequence(
    rules: Rule[],
    data: any,
    context: any,
    trace?: TraceEntry[],
  ): EvaluateResult {
    let matched = false;
    let current = data;
    let lastResult: any;

    for (const rule of rules) {
      if (!(rule instanceof Rule)) {
        throw new TypeError('A rule sequence may only contain Rule instances');
      }
      const outcome = rule.run(current, context, trace);
      if (outcome.match) {
        matched = true;
        lastResult = outcome.result;
        if (rule.continuous) {
          current = outcome.result;
          continue;
        }
        return { match: true, result: outcome.result };
      }
    }

    return matched ? { match: true, result: lastResult } : { match: false };
  }
}
