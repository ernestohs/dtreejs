import { ParseError } from './errors';

/**
 * Token categories produced by the {@link tokenize} scanner. A plain (non-const)
 * enum keeps the lexer compatible with `isolatedModules` transpilers such as
 * ts-jest and Babel.
 */
export enum TokenType {
  Number = 'Number',
  String = 'String',
  Boolean = 'Boolean',
  Null = 'Null',
  Identifier = 'Identifier',
  Punctuator = 'Punctuator',
  EOF = 'EOF',
}

export interface Token {
  type: TokenType;
  value: string;
  /** Zero-based index of the token's first character in the source. */
  start: number;
}

/** Multi-character operators must precede their prefixes for maximal munch. */
const PUNCTUATORS = [
  '===',
  '!==',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '<',
  '>',
  '!',
  '+',
  '-',
  '*',
  '/',
  '%',
  '(',
  ')',
  '[',
  ']',
  '.',
  ',',
  '?',
  ':',
];

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isIdentifierStart(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
}

function isIdentifierPart(ch: string): boolean {
  return isIdentifierStart(ch) || isDigit(ch);
}

/**
 * Convert an expression string into a flat list of tokens terminated by an
 * `EOF` token. Throws {@link ParseError} on unterminated strings or characters
 * that are not part of the supported grammar.
 */
export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const length = source.length;
  let i = 0;

  while (i < length) {
    const ch = source.charAt(i);

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    const start = i;

    // Numbers: 42, 3.14, .5, 1e3, 2.5e-2
    if (isDigit(ch) || (ch === '.' && isDigit(source.charAt(i + 1)))) {
      let num = '';
      while (i < length && isDigit(source.charAt(i))) {
        num += source.charAt(i++);
      }
      if (source.charAt(i) === '.') {
        num += source.charAt(i++);
        while (i < length && isDigit(source.charAt(i))) {
          num += source.charAt(i++);
        }
      }
      if (source.charAt(i) === 'e' || source.charAt(i) === 'E') {
        num += source.charAt(i++);
        if (source.charAt(i) === '+' || source.charAt(i) === '-') {
          num += source.charAt(i++);
        }
        while (i < length && isDigit(source.charAt(i))) {
          num += source.charAt(i++);
        }
      }
      tokens.push({ type: TokenType.Number, value: num, start });
      continue;
    }

    // String literals with a small set of escape sequences.
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let str = '';
      while (i < length && source.charAt(i) !== quote) {
        if (source.charAt(i) === '\\') {
          i++;
          const esc = source.charAt(i++);
          switch (esc) {
            case 'n':
              str += '\n';
              break;
            case 't':
              str += '\t';
              break;
            case 'r':
              str += '\r';
              break;
            case '\\':
              str += '\\';
              break;
            case "'":
              str += "'";
              break;
            case '"':
              str += '"';
              break;
            default:
              str += esc;
          }
        } else {
          str += source.charAt(i++);
        }
      }
      if (i >= length) {
        throw new ParseError('Unterminated string literal in expression');
      }
      i++; // consume closing quote
      tokens.push({ type: TokenType.String, value: str, start });
      continue;
    }

    // Identifiers and keyword literals.
    if (isIdentifierStart(ch)) {
      let name = '';
      while (i < length && isIdentifierPart(source.charAt(i))) {
        name += source.charAt(i++);
      }
      let type = TokenType.Identifier;
      if (name === 'true' || name === 'false') {
        type = TokenType.Boolean;
      } else if (name === 'null') {
        type = TokenType.Null;
      }
      tokens.push({ type, value: name, start });
      continue;
    }

    // Operators and structural punctuation (maximal munch).
    const matched = PUNCTUATORS.filter(
      candidate => source.slice(i, i + candidate.length) === candidate,
    )[0];
    if (matched) {
      tokens.push({ type: TokenType.Punctuator, value: matched, start });
      i += matched.length;
      continue;
    }

    throw new ParseError(`Unexpected character '${ch}' at position ${i} in expression`);
  }

  tokens.push({ type: TokenType.EOF, value: '', start: i });
  return tokens;
}
