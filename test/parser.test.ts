import { ParseError } from '../src/errors';
import { BinaryNode, LogicalNode, Node, parse } from '../src/parser';

describe('parser', () => {
  it('parses literals', () => {
    expect(parse('42')).toEqual({ type: 'Literal', value: 42 });
    expect(parse("'hi'")).toEqual({ type: 'Literal', value: 'hi' });
    expect(parse('true')).toEqual({ type: 'Literal', value: true });
    expect(parse('null')).toEqual({ type: 'Literal', value: null });
  });

  it('honours arithmetic precedence (* before +)', () => {
    const node = parse('1 + 2 * 3') as BinaryNode;
    expect(node.type).toBe('Binary');
    expect(node.operator).toBe('+');
    expect((node.right as BinaryNode).operator).toBe('*');
  });

  it('is left-associative for equal precedence', () => {
    const node = parse('1 - 2 - 3') as BinaryNode;
    // ((1 - 2) - 3): the left child is itself a subtraction.
    expect((node.left as BinaryNode).operator).toBe('-');
    expect((node.right as Node).type).toBe('Literal');
  });

  it('groups logical operators as Logical nodes with correct precedence', () => {
    const node = parse('a && b || c') as LogicalNode;
    // || binds looser than &&, so root is ||.
    expect(node.type).toBe('Logical');
    expect(node.operator).toBe('||');
    expect((node.left as LogicalNode).operator).toBe('&&');
  });

  it('parses member access, computed access, and calls', () => {
    expect(parse('a.b')).toMatchObject({ type: 'Member', computed: false });
    expect(parse('a["b"]')).toMatchObject({ type: 'Member', computed: true });
    expect(parse('f(1, 2)')).toMatchObject({ type: 'Call', arguments: [{}, {}] });
  });

  it('parses the ternary conditional right-associatively', () => {
    const node = parse('a ? b : c ? d : e');
    expect(node).toMatchObject({ type: 'Conditional' });
    expect((node as any).alternate.type).toBe('Conditional');
  });

  it('respects explicit parentheses', () => {
    const node = parse('(1 + 2) * 3') as BinaryNode;
    expect(node.operator).toBe('*');
    expect((node.left as BinaryNode).operator).toBe('+');
  });

  it('throws on trailing tokens', () => {
    expect(() => parse('1 2')).toThrow(ParseError);
  });

  it('throws on a dangling operator', () => {
    expect(() => parse('1 +')).toThrow(ParseError);
  });

  it('throws when a property name is missing after a dot', () => {
    expect(() => parse('a.')).toThrow(/property name/);
  });

  it('throws on an unclosed group', () => {
    expect(() => parse('(1')).toThrow(/Expected '\)'/);
  });

  it('throws on an unclosed computed member', () => {
    expect(() => parse('a[1')).toThrow(/Expected '\]'/);
  });

  it('throws when an expression starts with an unexpected punctuator', () => {
    expect(() => parse('* 5')).toThrow(/Unexpected token/);
  });
});
