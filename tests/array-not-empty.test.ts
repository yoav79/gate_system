import { describe, it, expect } from 'vitest';
import { createArrayNotEmptyEvaluator, validateParams } from '../src/gate-system/array-not-empty.js';

describe('TASK-014 — array-not-empty evaluator', () => {
  describe('AC-001: array con elementos → PASS', () => {
    it('retorna PASS para [1,2,3] en context', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'items' });
      const result = evaluator.evaluate({ items: [1, 2, 3] }, {});
      expect(result).toBe('PASS');
    });

    it('retorna PASS para [1,2,3] en evidence', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'data' });
      const result = evaluator.evaluate({}, { data: [1, 2, 3] });
      expect(result).toBe('PASS');
    });

    it('retorna PASS para array con un solo elemento', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'items' });
      const result = evaluator.evaluate({ items: ['único'] }, {});
      expect(result).toBe('PASS');
    });
  });

  describe('AC-002: array vacío → FAIL', () => {
    it('retorna FAIL para []', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'items' });
      const result = evaluator.evaluate({ items: [] }, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('AC-003: no es array → FAIL', () => {
    it('retorna FAIL para string', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'x' });
      const result = evaluator.evaluate({ x: 'hello' }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para objeto', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'obj' });
      const result = evaluator.evaluate({ obj: { a: 1 } }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para null', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'val' });
      const result = evaluator.evaluate({ val: null }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para ruta inexistente', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'missing' });
      const result = evaluator.evaluate({}, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para número', () => {
      const evaluator = createArrayNotEmptyEvaluator({ path: 'n' });
      const result = evaluator.evaluate({ n: 42 }, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('validateParams', () => {
    it('acepta { path } válido', () => {
      expect(validateParams({ path: 'a' })).toEqual({ path: 'a' });
    });
  });
});
