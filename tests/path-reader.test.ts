import { describe, it, expect } from 'vitest';
import { readPath } from '../src/gate-engine/path-reader.js';

describe('TASK-005 — readPath', () => {
  describe('AC-001: ruta existente devuelve el valor correcto', () => {
    it('lee valor anidado "a.b.c"', () => {
      const root = { a: { b: { c: 42 } } };
      expect(readPath(root, 'a.b.c')).toBe(42);
    });

    it('lee objeto intermedio "a.b"', () => {
      const root = { a: { b: { c: 42 } } };
      expect(readPath(root, 'a.b')).toEqual({ c: 42 });
    });

    it('lee propiedad de primer nivel "a"', () => {
      const root = { a: 1 };
      expect(readPath(root, 'a')).toBe(1);
    });

    it('lee string', () => {
      const root = { a: 'hello' };
      expect(readPath(root, 'a')).toBe('hello');
    });

    it('lee null como valor válido', () => {
      const root = { a: null };
      expect(readPath(root, 'a')).toBeNull();
    });

    it('lee booleano', () => {
      const root = { a: { b: true } };
      expect(readPath(root, 'a.b')).toBe(true);
    });
  });

  describe('AC-002: ruta no existente devuelve undefined', () => {
    it('ruta inexistente "a.x.y"', () => {
      const root = { a: { b: 1 } };
      expect(readPath(root, 'a.x.y')).toBeUndefined();
    });

    it('primera propiedad inexistente "b"', () => {
      const root = { a: 1 };
      expect(readPath(root, 'b')).toBeUndefined();
    });

    it('ruta más larga que el objeto "a.b.c"', () => {
      const root = { a: 1 };
      expect(readPath(root, 'a.b.c')).toBeUndefined();
    });

    it('ruta vacía retorna root', () => {
      const root = { a: 1 };
      expect(readPath(root, '')).toEqual({ a: 1 });
    });
  });

  describe('AC-003: ruta __proto__ devuelve undefined', () => {
    it('__proto__.polluted es bloqueado', () => {
      const root = { __proto__: { polluted: true } };
      expect(readPath(root, '__proto__.polluted')).toBeUndefined();
    });

    it('a.__proto__.x es bloqueado', () => {
      const root = { a: { __proto__: { x: 1 } } };
      expect(readPath(root, 'a.__proto__.x')).toBeUndefined();
    });

    it('__proto__ solo es bloqueado', () => {
      const root = { __proto__: { x: 1 } };
      expect(readPath(root, '__proto__')).toBeUndefined();
    });
  });

  describe('AC-004: ruta constructor devuelve undefined', () => {
    it('constructor.prototype.x es bloqueado', () => {
      const root = { constructor: { prototype: { x: 1 } } };
      expect(readPath(root, 'constructor.prototype.x')).toBeUndefined();
    });

    it('a.constructor.name es bloqueado', () => {
      const root = { a: { constructor: { name: 'test' } } };
      expect(readPath(root, 'a.constructor.name')).toBeUndefined();
    });

    it('constructor solo es bloqueado', () => {
      const root = { constructor: 1 };
      expect(readPath(root, 'constructor')).toBeUndefined();
    });
  });

  describe('AC-005: ruta prototype devuelve undefined', () => {
    it('prototype.x es bloqueado', () => {
      const root = { prototype: { x: 1 } };
      expect(readPath(root, 'prototype.x')).toBeUndefined();
    });

    it('a.prototype.value es bloqueado', () => {
      const root = { a: { prototype: { value: 42 } } };
      expect(readPath(root, 'a.prototype.value')).toBeUndefined();
    });

    it('prototype solo es bloqueado', () => {
      const root = { prototype: 1 };
      expect(readPath(root, 'prototype')).toBeUndefined();
    });
  });

  describe('AC-006: no se muta el objeto original', () => {
    it('conserva el objeto después de leer ruta existente', () => {
      const root = { a: { b: 1 }, c: 2 };
      readPath(root, 'a.b');
      expect(root).toEqual({ a: { b: 1 }, c: 2 });
    });

    it('conserva el objeto después de leer ruta inexistente', () => {
      const root = { a: { b: 1 } };
      readPath(root, 'a.x.y');
      expect(root).toEqual({ a: { b: 1 } });
    });

    it('conserva objetos anidados', () => {
      const inner = { z: 9, a: 1 };
      const root = { outer: inner };
      readPath(root, 'outer.z');
      expect(Object.keys(inner)).toEqual(['z', 'a']);
    });
  });

  describe('Lectura sobre arrays', () => {
    it('lee elemento de array por índice numérico', () => {
      const root = { items: [10, 20, 30] };
      expect(readPath(root, 'items.1')).toBe(20);
    });

    it('lee primer elemento de array', () => {
      const root = { items: ['a', 'b', 'c'] };
      expect(readPath(root, 'items.0')).toBe('a');
    });

    it('índice fuera de rango retorna undefined', () => {
      const root = { items: [1, 2, 3] };
      expect(readPath(root, 'items.5')).toBeUndefined();
    });

    it('lee objeto dentro de array', () => {
      const root = { items: [{ name: 'first' }, { name: 'second' }] };
      expect(readPath(root, 'items.1.name')).toBe('second');
    });

    it('array anidado en array', () => {
      const root = { matrix: [[1, 2], [3, 4]] };
      expect(readPath(root, 'matrix.1.0')).toBe(3);
    });

    it('segmento no numérico en array retorna undefined', () => {
      const root = { items: [1, 2, 3] };
      expect(readPath(root, 'items.foo')).toBeUndefined();
    });
  });

  describe('Bloqueo en segmentos intermedios', () => {
    it('__proto__ en medio de la ruta', () => {
      const root = { a: { __proto__: { b: { c: 1 } } } };
      expect(readPath(root, 'a.__proto__.b.c')).toBeUndefined();
    });

    it('constructor en medio de la ruta', () => {
      const root = { a: { constructor: { b: 1 } } };
      expect(readPath(root, 'a.constructor.b')).toBeUndefined();
    });

    it('prototype en medio de la ruta', () => {
      const root = { a: { prototype: { b: 1 } } };
      expect(readPath(root, 'a.prototype.b')).toBeUndefined();
    });
  });

  describe('Valores null o undefined durante el recorrido', () => {
    it('null como valor intermedio retorna undefined', () => {
      const root = { a: null };
      expect(readPath(root, 'a.b')).toBeUndefined();
    });

    it('undefined como valor intermedio retorna undefined', () => {
      const root = { a: undefined };
      expect(readPath(root, 'a.b')).toBeUndefined();
    });

    it('root null retorna undefined', () => {
      expect(readPath(null, 'a')).toBeUndefined();
    });

    it('root undefined retorna undefined', () => {
      expect(readPath(undefined, 'a')).toBeUndefined();
    });
  });
});
