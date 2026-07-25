import { describe, it, expect } from 'vitest';
import {
  createStringNotEmptyEvaluator,
  validateParams,
} from '../src/gate-system/string-not-empty.js';

describe('TASK-010 — string-not-empty evaluator', () => {
  describe('AC-001: string no vacío → PASS', () => {
    it('retorna PASS para string no vacío en context', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'name' });
      const result = evaluator.evaluate({ name: 'hello' }, {});
      expect(result).toBe('PASS');
    });

    it('retorna PASS para string no vacío en evidence', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'title' });
      const result = evaluator.evaluate({}, { title: 'valid' });
      expect(result).toBe('PASS');
    });
  });

  describe('AC-002: string vacío → FAIL', () => {
    it('retorna FAIL para string vacío en context', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'name' });
      const result = evaluator.evaluate({ name: '' }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para string vacío en evidence', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'desc' });
      const result = evaluator.evaluate({}, { desc: '' });
      expect(result).toBe('FAIL');
    });
  });

  describe('AC-003: null o no string → FAIL', () => {
    it('retorna FAIL para null', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'value' });
      const result = evaluator.evaluate({ value: null }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para número', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'count' });
      const result = evaluator.evaluate({ count: 42 }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para objeto', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'data' });
      const result = evaluator.evaluate({ data: { x: 1 } }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL para ruta inexistente', () => {
      const evaluator = createStringNotEmptyEvaluator({ path: 'nonexistent' });
      const result = evaluator.evaluate({}, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('validateParams', () => {
    it('acepta { path: "valid" }', () => {
      expect(validateParams({ path: 'a.b' })).toEqual({ path: 'a.b' });
    });

    it('rechaza params sin path', () => {
      expect(() => validateParams({})).toThrow();
    });
  });
});
