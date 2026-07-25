import { describe, it, expect } from 'vitest';
import { sha256Hash } from '../src/gate-system/hash.js';
import { canonicalStringify } from '../src/gate-system/canonical-json.js';

describe('TASK-002 — sha256Hash', () => {
  describe('AC-001: hash SHA-256 válido de 64 caracteres hex', () => {
    it('devuelve un string de exactamente 64 caracteres hexadecimales', () => {
      const hash = sha256Hash('hello');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('produce el hash conocido de "hello"', () => {
      const hash = sha256Hash('hello');
      expect(hash).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
    });
  });

  describe('AC-002: mismo input produce mismo hash (determinismo)', () => {
    it('produces identical hash across multiple invocations', () => {
      const first = sha256Hash('test');
      const second = sha256Hash('test');
      const third = sha256Hash('test');
      expect(first).toBe(second);
      expect(second).toBe(third);
    });
  });

  describe('AC-003: inputs diferentes producen hashes diferentes', () => {
    it('hashes distintos para strings distintos', () => {
      const hashA = sha256Hash('a');
      const hashB = sha256Hash('b');
      expect(hashA).not.toBe(hashB);
    });

    it('hashes distintos para strings de contenido diferente', () => {
      const hash1 = sha256Hash('hello');
      const hash2 = sha256Hash('world');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('AC-004: hash calculado sobre output de canonicalStringify', () => {
    it('dos objetos equivalentes con distinto orden de claves producen el mismo hash', () => {
      const objA = { b: 2, a: 1 };
      const objB = { a: 1, b: 2 };

      const canonicalA = canonicalStringify(objA);
      const canonicalB = canonicalStringify(objB);

      expect(canonicalA).toBe(canonicalB);

      const hashA = sha256Hash(canonicalA);
      const hashB = sha256Hash(canonicalB);

      expect(hashA).toBe(hashB);
    });

    it('hash de canonicalStringify({ z: 1, a: 2 }) es consistente', () => {
      const obj = { z: 1, a: 2 };
      const canonical = canonicalStringify(obj);
      const hash = sha256Hash(canonical);

      expect(canonical).toBe('{"a":2,"z":1}');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });
  });
});
