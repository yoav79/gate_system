import { describe, it, expect } from 'vitest';
import { existsPath, readPath } from '../src/gate-system/path-reader.js';

describe('TASK-006 — existsPath', () => {
  describe('AC-001: ruta existente devuelve true', () => {
    it('lee valor anidado "a.b.c"', () => {
      expect(existsPath({ a: { b: { c: 1 } } }, 'a.b.c')).toBe(true);
    });

    it('lee objeto intermedio "a.b"', () => {
      expect(existsPath({ a: { b: { c: 1 } } }, 'a.b')).toBe(true);
    });

    it('lee propiedad de primer nivel "a"', () => {
      expect(existsPath({ a: 1 }, 'a')).toBe(true);
    });

    it('ruta vacía retorna true', () => {
      expect(existsPath({ a: 1 }, '')).toBe(true);
    });
  });

  describe('AC-002: ruta no existente devuelve false', () => {
    it('ruta inexistente "a.x.y"', () => {
      expect(existsPath({ a: { b: 1 } }, 'a.x.y')).toBe(false);
    });

    it('primera propiedad inexistente "b"', () => {
      expect(existsPath({ a: 1 }, 'b')).toBe(false);
    });

    it('ruta más larga que el objeto "a.b.c"', () => {
      expect(existsPath({ a: 1 }, 'a.b.c')).toBe(false);
    });

    it('objeto sin la propiedad', () => {
      expect(existsPath({ a: 1 }, 'missing')).toBe(false);
    });
  });

  describe('AC-003: ruta __proto__ devuelve false', () => {
    it('__proto__.polluted es bloqueado', () => {
      expect(existsPath({ __proto__: { polluted: true } }, '__proto__.polluted')).toBe(false);
    });

    it('a.__proto__.x es bloqueado', () => {
      expect(existsPath({ a: { __proto__: { x: 1 } } }, 'a.__proto__.x')).toBe(false);
    });

    it('__proto__ solo es bloqueado', () => {
      expect(existsPath({ __proto__: { x: 1 } }, '__proto__')).toBe(false);
    });
  });

  describe('AC-004: no se muta el objeto original', () => {
    it('conserva el objeto después de verificar ruta existente', () => {
      const obj = { a: { b: 1 }, c: 2 };
      existsPath(obj, 'a.b');
      expect(obj).toEqual({ a: { b: 1 }, c: 2 });
    });

    it('conserva el objeto después de verificar ruta inexistente', () => {
      const obj = { a: { b: 1 } };
      existsPath(obj, 'a.x.y');
      expect(obj).toEqual({ a: { b: 1 } });
    });

    it('conserva objetos anidados', () => {
      const inner = { z: 9, a: 1 };
      const obj = { outer: inner };
      existsPath(obj, 'outer.z');
      expect(Object.keys(inner)).toEqual(['z', 'a']);
    });
  });

  describe('Propiedad existente con valor undefined', () => {
    it('{ a: undefined }, ruta "a" → true', () => {
      expect(existsPath({ a: undefined }, 'a')).toBe(true);
    });

    it('{ a: { b: undefined } }, ruta "a.b" → true', () => {
      expect(existsPath({ a: { b: undefined } }, 'a.b')).toBe(true);
    });

    it('{ a: { b: undefined } }, ruta "a.b.c" → false (no se puede traversar undefined)', () => {
      expect(existsPath({ a: { b: undefined } }, 'a.b.c')).toBe(false);
    });
  });

  describe('Rechazo de propiedades heredadas', () => {
    it('propiedad heredada "toString" → false', () => {
      expect(existsPath({}, 'toString')).toBe(false);
    });

    it('propiedad heredada "hasOwnProperty" → false', () => {
      expect(existsPath({}, 'hasOwnProperty')).toBe(false);
    });

    it('propiedad own "a" → true', () => {
      expect(existsPath({ a: 1 }, 'a')).toBe(true);
    });
  });

  describe('Recorrido sobre arrays', () => {
    it('acceso válido a un índice de array → true', () => {
      expect(existsPath({ items: [1, 2, 3] }, 'items.0')).toBe(true);
    });

    it('índice fuera de rango → false', () => {
      expect(existsPath({ items: [1, 2, 3] }, 'items.5')).toBe(false);
    });

    it('segmento no numérico en array → false', () => {
      expect(existsPath({ items: [1, 2, 3] }, 'items.foo')).toBe(false);
    });

    it('array anidado en array', () => {
      expect(existsPath({ matrix: [[1, 2], [3, 4]] }, 'matrix.1.0')).toBe(true);
    });

    it('objeto dentro de array', () => {
      expect(existsPath({ items: [{ name: 'first' }, { name: 'second' }] }, 'items.1.name')).toBe(true);
    });
  });

  describe('Bloqueo de segmentos peligrosos', () => {
    it('constructor → false', () => {
      expect(existsPath({ constructor: 1 }, 'constructor')).toBe(false);
    });

    it('a.constructor.name → false', () => {
      expect(existsPath({ a: { constructor: { name: 'test' } } }, 'a.constructor.name')).toBe(false);
    });

    it('constructor.prototype.x → false', () => {
      expect(existsPath({ constructor: { prototype: { x: 1 } } }, 'constructor.prototype.x')).toBe(false);
    });

    it('prototype → false', () => {
      expect(existsPath({ prototype: 1 }, 'prototype')).toBe(false);
    });

    it('a.prototype.value → false', () => {
      expect(existsPath({ a: { prototype: { value: 42 } } }, 'a.prototype.value')).toBe(false);
    });

    it('prototype.x → false', () => {
      expect(existsPath({ prototype: { x: 1 } }, 'prototype.x')).toBe(false);
    });

    it('__proto__ en medio de la ruta → false', () => {
      expect(existsPath({ a: { __proto__: { b: { c: 1 } } } }, 'a.__proto__.b.c')).toBe(false);
    });

    it('constructor en medio de la ruta → false', () => {
      expect(existsPath({ a: { constructor: { b: 1 } } }, 'a.constructor.b')).toBe(false);
    });

    it('prototype en medio de la ruta → false', () => {
      expect(existsPath({ a: { prototype: { b: 1 } } }, 'a.prototype.b')).toBe(false);
    });
  });

  describe('Root null o undefined', () => {
    it('root null → false', () => {
      expect(existsPath(null, 'a')).toBe(false);
    });

    it('root undefined → false', () => {
      expect(existsPath(undefined, 'a')).toBe(false);
    });

    it('root null, ruta vacía → true', () => {
      expect(existsPath(null, '')).toBe(true);
    });

    it('root undefined, ruta vacía → true', () => {
      expect(existsPath(undefined, '')).toBe(true);
    });
  });

  describe('Consistencia con readPath', () => {
    it('readPath retorna undefined cuando existsPath retorna false para ruta inexistente', () => {
      const root = { a: { b: 1 } };
      expect(existsPath(root, 'a.x')).toBe(false);
      expect(readPath(root, 'a.x')).toBeUndefined();
    });

    it('readPath retorna undefined para __proto__ cuando existsPath retorna false', () => {
      const root = { __proto__: { x: 1 } };
      expect(existsPath(root, '__proto__.x')).toBe(false);
      expect(readPath(root, '__proto__.x')).toBeUndefined();
    });

    it('readPath retorna undefined para propiedad existente con valor undefined, existsPath retorna true', () => {
      const root = { a: undefined };
      expect(existsPath(root, 'a')).toBe(true);
      expect(readPath(root, 'a')).toBeUndefined();
    });
  });
});
