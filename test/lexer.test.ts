import { ParseError } from '../src/errors';
import { TokenType, tokenize } from '../src/lexer';

describe('lexer', () => {
  it('tokenizes numbers including decimals and exponents', () => {
    const kinds = tokenize('1 3.14 .5 2e3 1.5e-2').filter(t => t.type !== TokenType.EOF);
    expect(kinds.map(t => t.value)).toEqual(['1', '3.14', '.5', '2e3', '1.5e-2']);
    expect(kinds.every(t => t.type === TokenType.Number)).toBe(true);
  });

  it('tokenizes single and double quoted strings with escapes', () => {
    expect(tokenize('"a\\nb"')[0].value).toBe('a\nb');
    expect(tokenize("'it\\'s'")[0].value).toBe("it's");
  });

  it('handles the full set of recognised escapes and passes unknown ones through', () => {
    expect(tokenize('"\\r\\t\\\\\\"end"')[0].value).toBe('\r\t\\"end');
    // Unknown escapes fall through to the literal character.
    expect(tokenize("'\\q'")[0].value).toBe('q');
  });

  it('recognizes keyword literals', () => {
    expect(tokenize('true')[0].type).toBe(TokenType.Boolean);
    expect(tokenize('false')[0].type).toBe(TokenType.Boolean);
    expect(tokenize('null')[0].type).toBe(TokenType.Null);
  });

  it('performs maximal munch on multi-character operators', () => {
    const values = tokenize('a === b !== c')
      .filter(t => t.type === TokenType.Punctuator)
      .map(t => t.value);
    expect(values).toEqual(['===', '!==']);
  });

  it('always terminates with an EOF token', () => {
    const tokens = tokenize('x');
    expect(tokens[tokens.length - 1].type).toBe(TokenType.EOF);
  });

  it('throws on an unterminated string', () => {
    expect(() => tokenize('"oops')).toThrow(ParseError);
  });

  it('throws on an unexpected character', () => {
    expect(() => tokenize('a @ b')).toThrow(/Unexpected character/);
  });
});
