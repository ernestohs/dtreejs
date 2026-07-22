/**
 * Error thrown while tokenizing or parsing a rule expression. Indicates the
 * expression string is syntactically invalid and could not be turned into an
 * abstract syntax tree.
 */
export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParseError';
    // Restore the prototype chain; required when targeting ES5 (see
    // https://github.com/microsoft/TypeScript/wiki/Breaking-Changes#extending-built-ins-like-error-array-and-map-may-no-longer-work).
    Object.setPrototypeOf(this, ParseError.prototype);
  }
}

/**
 * Error thrown while evaluating a syntactically valid expression, e.g. reading
 * an unknown identifier, dereferencing `null`, touching a blocked property such
 * as `constructor`, or invoking a function that is not a registered helper.
 */
export class ExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExpressionError';
    Object.setPrototypeOf(this, ExpressionError.prototype);
  }
}
