import { describe, it, expect } from 'vitest';
import { createRequiredPathEvaluator, validateParams } from '../src/gate-system/required-path.js';

describe('TASK-009 — required-path evaluator', () => {
  describe('AC-001: ruta existe → PASS', () => {
    it('retorna PASS cuando la ruta existe en context', () => {
      const evaluator = createRequiredPathEvaluator({ path: 'a.b' });
      const result = evaluator.evaluate({ a: { b: 1 } }, {});
      expect(result).toBe('PASS');
    });

    it('retorna PASS cuando la ruta existe en evidence', () => {
      const evaluator = createRequiredPathEvaluator({ path: 'x.y' });
      const result = evaluator.evaluate({}, { x: { y: 'value' } });
      expect(result).toBe('PASS');
    });
  });

  describe('AC-002: ruta no existe → FAIL', () => {
    it('retorna FAIL cuando la ruta no existe ni en context ni evidence', () => {
      const evaluator = createRequiredPathEvaluator({ path: 'nonexistent.path' });
      const result = evaluator.evaluate({ a: 1 }, {});
      expect(result).toBe('FAIL');
    });

    it('retorna FAIL con context y evidence vacíos', () => {
      const evaluator = createRequiredPathEvaluator({ path: 'a.b.c' });
      const result = evaluator.evaluate({}, {});
      expect(result).toBe('FAIL');
    });
  });

  describe('AC-003: validateParams acepta { path: string }', () => {
    it('acepta { path: "valid.path" }', () => {
      const result = validateParams({ path: 'valid.path' });
      expect(result).toEqual({ path: 'valid.path' });
    });

    it('rechaza params sin path', () => {
      expect(() => validateParams({})).toThrow();
    });

    it('rechaza params con path vacío', () => {
      expect(() => validateParams({ path: '' })).toThrow();
    });

    it('rechaza params no objeto', () => {
      expect(() => validateParams('invalid')).toThrow();
    });
  });
});
