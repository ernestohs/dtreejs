/**
 * dtreejs — a lightweight, dependency-free decision-tree and rule engine that
 * compiles declarative JSON rules into a safe, sandboxed expression evaluator.
 *
 * @packageDocumentation
 */

export { Rule, ANONYMOUS } from './rule';
export { DecisionTree } from './decision-tree';
export { compileExpression, evaluate as evaluateExpression, parseArgumentNames } from './evaluator';
export { parse } from './parser';
export { tokenize, TokenType } from './lexer';
export { ParseError, ExpressionError } from './errors';
export * from './types';

import { DecisionTree } from './decision-tree';
import { Rule } from './rule';

/** @deprecated Legacy alias for {@link Rule}, retained for backwards compatibility. */
export const Case = Rule;
/** @deprecated Legacy alias for {@link DecisionTree}, retained for backwards compatibility. */
export const dtree = DecisionTree;

/** Default export bundling the primary entry points (for UMD/`require` ergonomics). */
export default { Rule, DecisionTree, Case: Rule, dtree: DecisionTree };
