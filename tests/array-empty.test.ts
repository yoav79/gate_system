import { describe, it, expect } from 'vitest';
import { createArrayEmptyEvaluator, validateParams } from '../src/gate-system/array-empty.js';

describe('TASK-013 — array-empty evaluator', () => {
  describe('AC-001: array vacío → PASS', () => {
    it('retorna PASS para [] en context', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'items' });
      const result = evaluator.evaluate({ items: [] }, {});
      expect(result).toBe('PASS');
    });

    it('retorna PASS para [] en evidence', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'data' });
      const result = evaluator.evaluate({}, { data: [] });
      expect(result).toBe('PASS');
    });
  });

  describe('AC-002: array con elementos → FAIL', () => {
    it('retorna FAIL para [1,2,3]', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'items' });
      const result = evaluator.evaluate({ items: [1, 2, 3] }, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('AC-003: no es array → FAIL', () => {
    it('retorna FAIL para string', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'x' });
      const result = evaluator.evaluate({ x: 'hello' }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para objeto', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'obj' });
      const result = evaluator.evaluate({ obj: { a: 1 } }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para null', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'val' });
      const result = evaluator.evaluate({ val: null }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para ruta inexistente', () => {
      const evaluator = createArrayEmptyEvaluator({ path: 'missing' });
      const result = evaluator.evaluate({}, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('validateParams', () => {
    it('acepta { path } válido', () => {
      expect(validateParams({ path: 'a' })).toEqual({ path: 'a' });
    });
  });
});
