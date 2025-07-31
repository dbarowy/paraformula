import { AST } from './ast';
import { Primitives as P, CharUtil as CU } from 'parsecco';
import { Expression as PE } from './expression';
import { Range as PR } from './range';
import { ReservedWords as PRW } from './reserved_words';

export namespace Paraformula {
  type Grammar = P.IParser<AST.Expression>;
  type Parser = (input: string) => AST.Expression;
  type YieldableParser = (input: string) => Generator<undefined, AST.Expression, undefined>;

  const { expr } = PE.createExpressionParser({
    reservedWords: PRW.createReservedWordConfigWithDefaults({}),
  });

  const defaultGrammar: Grammar = P.right<CU.CharStream, AST.Expression>(P.char('='))(expr(PR.rangeAny));

  export function createParser(grammar: Grammar): Parser {
    return input => parse(input, grammar);
  }

  /**
   * Parses an Excel formula and returns an AST.  Throws an
   * exception if the input is invalid.
   * @param input A formula string
   */
  export function parse(input: string, grammar = defaultGrammar): AST.Expression {
    const cs = new CU.CharStream(input);
    const it = grammar(cs);
    const elem = it.next();
    if (elem.done) {
      const output = elem.value;
      switch (output.tag) {
        case 'success':
          return output.result;
        case 'failure':
          throw new Error('Unable to parse input: ' + output.error_msg);
      }
    } else {
      throw new Error('This should never happen.');
    }
  }

  export function createYieldableParser(grammar: Grammar): YieldableParser {
    return input => yieldableParse(input, grammar);
  }

  /**
   * Parses an Excel formula and returns an AST.  Throws an
   * exception if the input is invalid. Yieldable.
   * @param input A formula string
   */
  export function* yieldableParse(
    input: string,
    grammar = defaultGrammar
  ): Generator<undefined, AST.Expression, undefined> {
    const cs = new CU.CharStream(input);
    const output = yield* grammar(cs);
    switch (output.tag) {
      case 'success':
        return output.result;
      case 'failure':
        throw new Error('Unable to parse input: ' + output.error_msg);
    }
  }
}
