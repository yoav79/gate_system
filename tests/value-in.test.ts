import { describe, it, expect } from 'vitest';
import { createValueInEvaluator, validateParams } from '../src/gate-system/value-in.js';

describe('TASK-012 — value-in evaluator', () => {
  describe('AC-001: valor en allowed → PASS', () => {
    it('string en allowed en context', () => {
      const evaluator = createValueInEvaluator({ path: 'status', allowed: ['a', 'b', 'c'] });
      const result = evaluator.evaluate({ status: 'a' }, {});
      expect(result).toBe('PASS');
    });

    it('número en allowed en evidence', () => {
      const evaluator = createValueInEvaluator({ path: 'level', allowed: [1, 2, 3] });
      const result = evaluator.evaluate({}, { level: 2 });
      expect(result).toBe('PASS');
    });

    it('booleano en allowed', () => {
      const evaluator = createValueInEvaluator({ path: 'flag', allowed: [true] });
      const result = evaluator.evaluate({ flag: true }, {});
      expect(result).toBe('PASS');
    });
  });

  describe('AC-002: valor no está en allowed → FAIL', () => {
    it('string fuera de allowed en context', () => {
      const evaluator = createValueInEvaluator({ path: 'status', allowed: ['a', 'b'] });
      const result = evaluator.evaluate({ status: 'x' }, {});
      expect(result).toBe('FAIL');
    });

    it('ruta inexistente devuelve FAIL', () => {
      const evaluator = createValueInEvaluator({ path: 'missing', allowed: ['a'] });
      const result = evaluator.evaluate({}, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('validateParams', () => {
    it('acepta { path, allowed } válido', () => {
      expect(validateParams({ path: 'x', allowed: [1, 2] })).toEqual({
        path: 'x',
        allowed: [1, 2],
      });
    });

    it('rechaza sin allowed', () => {
      expect(() => validateParams({ path: 'x' })).toThrow();
    });

    it('rechaza allowed no array', () => {
      expect(() => validateParams({ path: 'x', allowed: 'a' })).toThrow();
    });
  });
});
