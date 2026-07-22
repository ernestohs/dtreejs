import { ExpressionError } from './errors';
import { Node, parse } from './parser';
import { CompiledExpression, Helpers } from './types';

/**
 * Property names that may never be read through member access. Blocking these
 * severs the classic sandbox-escape chains (`x.constructor.constructor(...)`,
 * `__proto__` prototype pollution) at the root.
 */
const BLOCKED_PROPERTIES = ['__proto__', 'constructor', 'prototype'];

function isBlocked(key: string): boolean {
  return BLOCKED_PROPERTIES.indexOf(key) !== -1;
}

/**
 * Interpret an AST node against a set of positional arguments.
 *
 * This is the security boundary. There is no code generation and no access to
 * ambient scope: identifiers resolve only to declared argument names, member
 * access cannot touch blocked properties, and the only callable functions are
 * those the caller explicitly registered as helpers.
 */
function evaluateNode(node: Node, params: string[], values: any[], helpers: Helpers): any {
  switch (node.type) {
    case 'Literal':
      return node.value;

    case 'Identifier': {
      const index = params.indexOf(node.name);
      if (index === -1) {
        throw new ExpressionError(
          `Unknown identifier '${node.name}' (only declared arguments are accessible)`,
        );
      }
      return values[index];
    }

    case 'Member': {
      const object = evaluateNode(node.object, params, values, helpers);
      const key = node.computed
        ? String(evaluateNode(node.property, params, values, helpers))
        : (node.property as { name: string }).name;
      if (isBlocked(key)) {
        throw new ExpressionError(`Access to property '${key}' is not permitted`);
      }
      if (object === null || object === undefined) {
        throw new ExpressionError(`Cannot read property '${key}' of ${String(object)}`);
      }
      return (object as { [key: string]: any })[key];
    }

    case 'Unary': {
      const value = evaluateNode(node.argument, params, values, helpers);
      switch (node.operator) {
        case '!':
          return !value;
        case '-':
          return -value;
        case '+':
          return +value;
        /* istanbul ignore next: unreachable — the parser only emits known unary operators */
        default:
          throw new ExpressionError(`Unsupported unary operator '${node.operator}'`);
      }
    }

    case 'Logical': {
      const left = evaluateNode(node.left, params, values, helpers);
      if (node.operator === '&&') {
        return left ? evaluateNode(node.right, params, values, helpers) : left;
      }
      return left ? left : evaluateNode(node.right, params, values, helpers);
    }

    case 'Binary': {
      const left = evaluateNode(node.left, params, values, helpers);
      const right = evaluateNode(node.right, params, values, helpers);
      switch (node.operator) {
        case '+':
          return left + right;
        case '-':
          return left - right;
        case '*':
          return left * right;
        case '/':
          return left / right;
        case '%':
          return left % right;
        // Loose equality is intentionally supported by the expression language.
        case '==':
          return left == right; // tslint:disable-line:triple-equals
        case '!=':
          return left != right; // tslint:disable-line:triple-equals
        case '===':
          return left === right;
        case '!==':
          return left !== right;
        case '<':
          return left < right;
        case '>':
          return left > right;
        case '<=':
          return left <= right;
        case '>=':
          return left >= right;
        /* istanbul ignore next: unreachable — the parser only emits known binary operators */
        default:
          throw new ExpressionError(`Unsupported operator '${node.operator}'`);
      }
    }

    case 'Conditional':
      return evaluateNode(node.test, params, values, helpers)
        ? evaluateNode(node.consequent, params, values, helpers)
        : evaluateNode(node.alternate, params, values, helpers);

    case 'Call': {
      if (node.callee.type !== 'Identifier') {
        throw new ExpressionError('Only calls to registered helper functions are permitted');
      }
      const name = node.callee.name;
      if (
        !Object.prototype.hasOwnProperty.call(helpers, name) ||
        typeof helpers[name] !== 'function'
      ) {
        throw new ExpressionError(`'${name}' is not a registered helper function`);
      }
      const args = node.arguments.map(arg => evaluateNode(arg, params, values, helpers));
      return helpers[name].apply(null, args);
    }
  }
}

/**
 * Split a comma-separated argument declaration (e.g. `"customer, ctx"`) into a
 * list of trimmed names.
 */
export function parseArgumentNames(spec?: string): string[] {
  if (!spec) {
    return [];
  }
  return spec
    .split(',')
    .map(part => part.trim())
    .filter(name => name.length > 0);
}

/**
 * Parse an expression once and return a reusable function that binds its
 * positional arguments and evaluates safely. Parse-once / evaluate-many mirrors
 * the performance profile of the original `new Function` approach without its
 * security cost.
 */
export function compileExpression(
  source: string,
  params: string[] = [],
  helpers: Helpers = {},
): CompiledExpression {
  const ast = parse(source);
  return function compiled(...args: any[]): any {
    return evaluateNode(ast, params, args, helpers);
  };
}

/**
 * Convenience one-shot evaluation of an expression against a named scope. Useful
 * for tests and ad-hoc use; prefer {@link compileExpression} in hot paths.
 */
export function evaluate(
  source: string,
  scope: { [name: string]: any } = {},
  helpers: Helpers = {},
): any {
  const names = Object.keys(scope);
  const values = names.map(name => scope[name]);
  return evaluateNode(parse(source), names, values, helpers);
}
