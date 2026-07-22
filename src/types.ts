/**
 * Public type definitions for the dtreejs rule model and evaluation results.
 *
 * A "model" is the plain, serialization-friendly JSON that describes a tree of
 * rules. `DecisionTree` compiles a model into runtime `Rule` instances.
 */

/** JSON-serializable primitive values allowed as literal rule results. */
export type Primitive = string | number | boolean | null;

/**
 * Declarative predicate. `condition` is a safe expression evaluated against the
 * named `arguments`. For example `{ arguments: 'customer', condition:
 * 'customer.age < 25' }`.
 */
export interface PredicateModel {
  /** Comma-separated argument names bound positionally to `evaluate(data, context)`. */
  arguments?: string;
  /** Safe expression returning a truthy/falsy value. */
  condition: string;
}

/**
 * Declarative action that computes a value from a safe expression, e.g.
 * `{ arguments: 'customer', func: 'customer.basePremium * 1.5' }`.
 */
export interface ExpressionAction {
  /** Comma-separated argument names bound positionally to `evaluate(data, context)`. */
  arguments?: string;
  /** Safe expression returning the action's result. */
  func: string;
}

/** A tree of rules evaluated top to bottom (after priority ordering). */
export interface TreeModel {
  cases: RuleModel[];
}

/**
 * A single rule node. `func` is the optional predicate (defaults to always
 * match); `result` is the action taken when the predicate matches.
 */
export interface RuleModel {
  /** Stable identifier surfaced in evaluation traces. */
  id?: string;
  /** Higher priority rules are evaluated first. Defaults to `0`. */
  priority?: number;
  /**
   * When `true`, a matched rule's result feeds the next rule as input instead
   * of terminating evaluation (pipeline / continuous mode).
   */
  cont?: boolean;
  /** Optional predicate. Omit to always match. */
  func?: PredicateModel;
  /** Action to perform on match: an expression, a nested tree, or a literal. */
  result?: ActionModel;
}

/**
 * The action attached to a rule. Resolved at build time to:
 *  - an {@link ExpressionAction} → compiled to a safe function,
 *  - a {@link TreeModel} (has a `cases` array) → a nested sub-tree,
 *  - anything else → returned verbatim as a literal result.
 */
export type ActionModel = ExpressionAction | TreeModel | Primitive | object | undefined;

/** Options for a single {@link Rule.evaluate} call. */
export interface EvaluateOptions {
  /** Collect a per-rule audit trail into the result's `trace` field. */
  trace?: boolean;
}

/** One entry in an evaluation trace. */
export interface TraceEntry {
  ruleId: string;
  matched: boolean;
}

/** The outcome of evaluating a rule or tree. */
export interface EvaluateResult<T = any> {
  /** `true` when a rule matched and produced a result. */
  match: boolean;
  /** The value produced by the matching action, when `match` is `true`. */
  result?: T;
  /** Present only when `EvaluateOptions.trace` was enabled. */
  trace?: TraceEntry[];
}

/**
 * Named, safe functions that expressions are permitted to call. Expressions can
 * only invoke helpers registered here — never ambient globals. For example
 * `{ helpers: { abs: Math.abs, round: Math.round } }` enables `abs(x)`.
 */
export interface Helpers {
  [name: string]: (...args: any[]) => any;
}

/** Options passed to a {@link DecisionTree} builder. */
export interface BuildOptions {
  /** Whitelist of callable helper functions available to every expression. */
  helpers?: Helpers;
}

/** A compiled expression: bind positional arguments, get a value back. */
export type CompiledExpression = (...args: any[]) => any;
