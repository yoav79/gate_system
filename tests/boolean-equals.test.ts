import { describe, it, expect } from 'vitest';
import { createBooleanEqualsEvaluator, validateParams } from '../src/gate-system/boolean-equals.js';

describe('TASK-011 — boolean-equals evaluator', () => {
  describe('AC-001: booleano coincide con expected → PASS', () => {
    it('true coincide con expected true en context', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'flag', expected: true });
      const result = evaluator.evaluate({ flag: true }, {});
      expect(result).toBe('PASS');
    });

    it('false coincide con expected false en evidence', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'active', expected: false });
      const result = evaluator.evaluate({}, { active: false });
      expect(result).toBe('PASS');
    });
  });

  describe('AC-002: booleano no coincide → FAIL', () => {
    it('true con expected false en context', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'flag', expected: false });
      const result = evaluator.evaluate({ flag: true }, {});
      expect(result).toBe('FAIL');
    });

    it('false con expected true en evidence', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'active', expected: true });
      const result = evaluator.evaluate({}, { active: false });
      expect(result).toBe('FAIL');
    });
  });

  describe('AC-003: no es booleano → FAIL', () => {
    it('string devuelve FAIL', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'value', expected: true });
      const result = evaluator.evaluate({ value: 'true' }, {});
      expect(result).toBe('FAIL');
    });

    it('número devuelve FAIL', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'n', expected: false });
      const result = evaluator.evaluate({ n: 0 }, {});
      expect(result).toBe('FAIL');
    });

    it('null devuelve FAIL', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'x', expected: true });
      const result = evaluator.evaluate({ x: null }, {});
      expect(result).toBe('FAIL');
    });

    it('ruta inexistente devuelve FAIL', () => {
      const evaluator = createBooleanEqualsEvaluator({ path: 'missing', expected: true });
      const result = evaluator.evaluate({}, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('validateParams', () => {
    it('acepta { path, expected } válido', () => {
      expect(validateParams({ path: 'a.b', expected: true })).toEqual({
        path: 'a.b',
        expected: true,
      });
    });

    it('rechaza sin expected', () => {
      expect(() => validateParams({ path: 'x' })).toThrow();
    });

    it('rechaza expected no booleano', () => {
      expect(() => validateParams({ path: 'x', expected: 'true' })).toThrow();
    });
  });
});
