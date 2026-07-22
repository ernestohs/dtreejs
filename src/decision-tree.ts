import { compileExpression, parseArgumentNames } from './evaluator';
import { Predicate, Rule, RuleAction } from './rule';
import { BuildOptions, ExpressionAction, PredicateModel, RuleModel, TreeModel } from './types';

function isTreeModel(value: any): value is TreeModel {
  return !!value && typeof value === 'object' && Array.isArray(value.cases);
}

function isExpressionAction(value: any): value is ExpressionAction {
  return (
    !!value && typeof value === 'object' && typeof (value as ExpressionAction).func === 'string'
  );
}

/**
 * Compiles a declarative {@link TreeModel} into runtime {@link Rule} instances.
 *
 * Building is a pure transformation: the input model is never mutated (rules are
 * ordered on a copy), and every expression is compiled through the safe
 * {@link compileExpression} evaluator rather than `new Function`.
 */
export class DecisionTree {
  private readonly options: BuildOptions;

  constructor(options: BuildOptions = {}) {
    this.options = options;
  }

  /**
   * Compile a model (object or JSON string) into a root {@link Rule}.
   */
  public build(model: TreeModel | string): Rule {
    const parsed: TreeModel = typeof model === 'string' ? JSON.parse(model) : model;
    return new Rule(true, this.buildRules(parsed));
  }

  private buildRules(model: TreeModel): Rule[] {
    const cases = model && Array.isArray(model.cases) ? model.cases : [];
    // Order by descending priority on a copy, with a stable index tie-break so
    // equal-priority rules keep their declared order regardless of engine sort
    // stability. The caller's `cases` array is never reordered.
    return cases
      .map((ruleModel, index) => ({ ruleModel, index }))
      .sort(
        (a, b) => (b.ruleModel.priority || 0) - (a.ruleModel.priority || 0) || a.index - b.index,
      )
      .map(entry => this.buildRule(entry.ruleModel));
  }

  private buildRule(model: RuleModel): Rule {
    const action = this.buildAction(model.result);
    const predicate = model.func ? this.buildPredicate(model.func) : true;
    return new Rule(predicate, action, !!model.cont, model.id);
  }

  private buildPredicate(model: PredicateModel): Predicate {
    return compileExpression(
      model.condition,
      parseArgumentNames(model.arguments),
      this.options.helpers,
    );
  }

  private buildAction(result: any): RuleAction {
    if (isExpressionAction(result)) {
      return compileExpression(
        result.func,
        parseArgumentNames(result.arguments),
        this.options.helpers,
      );
    }
    if (isTreeModel(result)) {
      // Nested sub-tree; helpers are inherited by construction.
      return new Rule(true, this.buildRules(result));
    }
    return result;
  }
}
