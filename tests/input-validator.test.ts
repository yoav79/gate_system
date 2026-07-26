import { describe, it, expect } from 'vitest';
import { validateInputSize } from '../src/gate-engine/input-validator.js';

describe('TASK-028 — validateInputSize', () => {
  describe('AC-001: input dentro del límite → procesado', () => {
    it('string pequeño es válido', () => {
      const result = validateInputSize('hello');
      expect(result.valid).toBe(true);
    });

    it('objeto pequeño es válido', () => {
      const result = validateInputSize({ a: 1, b: 2 });
      expect(result.valid).toBe(true);
    });

    it('input justo en el límite es válido', () => {
      const size = 100;
      const input = 'x'.repeat(size);
      const result = validateInputSize(input, size);
      expect(result.valid).toBe(true);
    });
  });

  describe('AC-002: input excede límite → error REQUEST_INVALID', () => {
    it('string grande es rechazado', () => {
      const input = 'x'.repeat(1024 * 100 + 1);
      const result = validateInputSize(input);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('exceeds maximum size');
    });

    it('objeto grande es rechazado con límite personalizado', () => {
      const input = { data: 'x'.repeat(1000) };
      const result = validateInputSize(input, 10);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('exceeds maximum size');
    });

    it('exactamente un byte sobre el límite es rechazado', () => {
      const limit = 5;
      const input = '123456';
      const result = validateInputSize(input, limit);
      expect(result.valid).toBe(false);
    });
  });
});
