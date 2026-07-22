import { ParseError } from './errors';
import { Token, tokenize, TokenType } from './lexer';

/**
 * Abstract syntax tree node types. The tree is a small, safe subset of
 * JavaScript expressions: literals, identifiers, member access, unary/binary/
 * logical operators, the ternary conditional, and calls. It deliberately has no
 * assignment, no statements, and no function definitions.
 */
export interface LiteralNode {
  type: 'Literal';
  value: any;
}
export interface IdentifierNode {
  type: 'Identifier';
  name: string;
}
export interface MemberNode {
  type: 'Member';
  object: Node;
  property: Node;
  computed: boolean;
}
export interface UnaryNode {
  type: 'Unary';
  operator: string;
  argument: Node;
}
export interface BinaryNode {
  type: 'Binary';
  operator: string;
  left: Node;
  right: Node;
}
export interface LogicalNode {
  type: 'Logical';
  operator: string;
  left: Node;
  right: Node;
}
export interface ConditionalNode {
  type: 'Conditional';
  test: Node;
  consequent: Node;
  alternate: Node;
}
export interface CallNode {
  type: 'Call';
  callee: Node;
  arguments: Node[];
}

export type Node =
  | LiteralNode
  | IdentifierNode
  | MemberNode
  | UnaryNode
  | BinaryNode
  | LogicalNode
  | ConditionalNode
  | CallNode;

/** Binary operator precedence (higher binds tighter). */
const BINARY_PRECEDENCE: { [operator: string]: number } = {
  '||': 1,
  '&&': 2,
  '==': 3,
  '!=': 3,
  '===': 3,
  '!==': 3,
  '<': 4,
  '>': 4,
  '<=': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '/': 6,
  '%': 6,
};

/**
 * A hand-written recursive-descent / precedence-climbing parser. It is small
 * enough to audit at a glance, which is the point: the whole security model
 * rests on the tree it produces containing nothing executable on its own.
 */
class Parser {
  private readonly tokens: Token[];
  private pos = 0;

  constructor(source: string) {
    this.tokens = tokenize(source);
  }

  public parse(): Node {
    const node = this.parseExpression();
    if (this.peek().type !== TokenType.EOF) {
      throw new ParseError(`Unexpected token '${this.peek().value}' in expression`);
    }
    return node;
  }

  private peek(): Token {
    return this.tokens[this.pos];
  }

  private isPunctuator(value: string): boolean {
    const token = this.peek();
    return token.type === TokenType.Punctuator && token.value === value;
  }

  private expectPunctuator(value: string): void {
    if (!this.isPunctuator(value)) {
      const found = this.peek().value || 'end of input';
      throw new ParseError(`Expected '${value}' but found '${found}' in expression`);
    }
    this.pos++;
  }

  private parseExpression(): Node {
    return this.parseConditional();
  }

  private parseConditional(): Node {
    const test = this.parseBinary(0);
    if (this.isPunctuator('?')) {
      this.pos++;
      const consequent = this.parseExpression();
      this.expectPunctuator(':');
      const alternate = this.parseConditional();
      return { type: 'Conditional', test, consequent, alternate };
    }
    return test;
  }

  private parseBinary(minPrecedence: number): Node {
    let left = this.parseUnary();
    for (;;) {
      const token = this.peek();
      if (token.type !== TokenType.Punctuator) {
        break;
      }
      const precedence = BINARY_PRECEDENCE[token.value];
      if (!precedence || precedence < minPrecedence) {
        break;
      }
      const operator = token.value;
      this.pos++;
      const right = this.parseBinary(precedence + 1);
      if (operator === '&&' || operator === '||') {
        left = { type: 'Logical', operator, left, right };
      } else {
        left = { type: 'Binary', operator, left, right };
      }
    }
    return left;
  }

  private parseUnary(): Node {
    const token = this.peek();
    if (
      token.type === TokenType.Punctuator &&
      (token.value === '!' || token.value === '-' || token.value === '+')
    ) {
      this.pos++;
      const argument = this.parseUnary();
      return { type: 'Unary', operator: token.value, argument };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Node {
    let node = this.parsePrimary();
    for (;;) {
      if (this.isPunctuator('.')) {
        this.pos++;
        const property = this.tokens[this.pos++];
        if (property.type !== TokenType.Identifier) {
          throw new ParseError(`Expected a property name after '.' but found '${property.value}'`);
        }
        node = {
          type: 'Member',
          object: node,
          property: { type: 'Identifier', name: property.value },
          computed: false,
        };
      } else if (this.isPunctuator('[')) {
        this.pos++;
        const property = this.parseExpression();
        this.expectPunctuator(']');
        node = { type: 'Member', object: node, property, computed: true };
      } else if (this.isPunctuator('(')) {
        this.pos++;
        const args = this.parseArguments();
        this.expectPunctuator(')');
        node = { type: 'Call', callee: node, arguments: args };
      } else {
        break;
      }
    }
    return node;
  }

  private parseArguments(): Node[] {
    const args: Node[] = [];
    if (this.isPunctuator(')')) {
      return args;
    }
    args.push(this.parseExpression());
    while (this.isPunctuator(',')) {
      this.pos++;
      args.push(this.parseExpression());
    }
    return args;
  }

  private parsePrimary(): Node {
    const token = this.peek();
    switch (token.type) {
      case TokenType.Number:
        this.pos++;
        return { type: 'Literal', value: parseFloat(token.value) };
      case TokenType.String:
        this.pos++;
        return { type: 'Literal', value: token.value };
      case TokenType.Boolean:
        this.pos++;
        return { type: 'Literal', value: token.value === 'true' };
      case TokenType.Null:
        this.pos++;
        return { type: 'Literal', value: null };
      case TokenType.Identifier:
        this.pos++;
        return { type: 'Identifier', name: token.value };
      case TokenType.Punctuator:
        if (token.value === '(') {
          this.pos++;
          const expression = this.parseExpression();
          this.expectPunctuator(')');
          return expression;
        }
        break;
    }
    throw new ParseError(`Unexpected token '${token.value || 'end of input'}' in expression`);
  }
}

/** Parse an expression string into an immutable {@link Node} tree. */
export function parse(source: string): Node {
  return new Parser(source).parse();
}
