import { describe, it, expect } from 'vitest';
import { canonicalStringify } from '../src/gate-engine/canonical-json.js';

describe('TASK-001 — canonicalStringify', () => {
  describe('AC-001: claves ordenadas alfabéticamente', () => {
    it('ordena claves de un objeto plano con claves desordenadas', () => {
      const input = { b: 2, a: 1, c: 3 };
      const result = canonicalStringify(input);
      expect(result).toBe('{"a":1,"b":2,"c":3}');
    });

    it('ordena claves cuando ya están ordenadas (idempotente)', () => {
      const input = { a: 1, b: 2, c: 3 };
      const result = canonicalStringify(input);
      expect(result).toBe('{"a":1,"b":2,"c":3}');
    });
  });

  describe('AC-002: claves ordenadas recursivamente en objetos anidados', () => {
    it('ordena claves en objeto anidado', () => {
      const input = { z: { c: 3, a: 1 }, b: 2 };
      const result = canonicalStringify(input);
      expect(result).toBe('{"b":2,"z":{"a":1,"c":3}}');
    });

    it('ordena claves en múltiples niveles de anidamiento', () => {
      const input = { d: { b: { d: 4, c: 3 }, a: 1 }, e: 5 };
      const result = canonicalStringify(input);
      expect(result).toBe('{"d":{"a":1,"b":{"c":3,"d":4}},"e":5}');
    });
  });

  describe('AC-003: mismo input produce mismo output (determinismo)', () => {
    it('produces identical string across multiple invocations', () => {
      const input = { b: 2, a: 1, nested: { z: 9, m: 5 } };
      const first = canonicalStringify(input);
      const second = canonicalStringify(input);
      const third = canonicalStringify(input);
      expect(first).toBe(second);
      expect(second).toBe(third);
    });
  });

  describe('AC-004: arrays preservan orden interno', () => {
    it('no modifica el orden de elementos en un array simple', () => {
      const input = { b: [3, 1, 2] };
      const result = canonicalStringify(input);
      expect(result).toBe('{"b":[3,1,2]}');
    });

    it('preserva orden de arrays con objetos internos', () => {
      const input = { items: [{ b: 2, a: 1 }, { d: 4, c: 3 }] };
      const result = canonicalStringify(input);
      expect(result).toBe('{"items":[{"a":1,"b":2},{"c":3,"d":4}]}');
    });
  });

  describe('Restricción 13: no mutar el input', () => {
    it('no muta el objeto original', () => {
      const input = { b: 2, a: 1 };
      canonicalStringify(input);
      expect(Object.keys(input)).toEqual(['b', 'a']);
    });

    it('no muta objetos anidados', () => {
      const inner = { z: 9, a: 1 };
      const input = { outer: inner };
      canonicalStringify(input);
      expect(Object.keys(inner)).toEqual(['z', 'a']);
    });
  });
});
