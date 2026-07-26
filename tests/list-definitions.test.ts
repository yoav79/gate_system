import { describe, it, expect, beforeEach } from 'vitest';
import { defaultRegistry, listDefinitions, registerDefinition } from '../src/gate-engine/registry.js';

beforeEach(() => {
  defaultRegistry.clear();
});

describe('TASK-022 — listDefinitions', () => {
  describe('AC-001: retorna array de referencias de definiciones', () => {
    it('retorna todas las definiciones registradas', () => {
      registerDefinition({ id: 'g1', version: '1.0', appliesTo: ['prod'] });
      registerDefinition({ id: 'g2', version: '2.0', appliesTo: ['dev'] });

      const refs = listDefinitions();
      expect(refs).toHaveLength(2);
      expect(refs.map(r => r.id)).toContain('g1');
      expect(refs.map(r => r.id)).toContain('g2');
    });
  });

  describe('AC-002: referencias incluyen id, version, description', () => {
    it('incluye id y version', () => {
      registerDefinition({ id: 'g1', version: '1.0', appliesTo: ['test'] });

      const refs = listDefinitions();
      expect(refs[0].id).toBe('g1');
      expect(refs[0].version).toBe('1.0');
    });

    it('incluye description cuando está presente', () => {
      registerDefinition({
        id: 'g1',
        version: '1.0',
        appliesTo: ['prod'],
        description: 'My first gate',
      });

      const refs = listDefinitions();
      expect(refs[0].description).toBe('My first gate');
    });

    it('description es undefined cuando no está definida', () => {
      registerDefinition({ id: 'g1', version: '1.0', appliesTo: ['dev'] });

      const refs = listDefinitions();
      expect(refs[0].description).toBeUndefined();
    });
  });

  describe('AC-003: array vacío si no hay definiciones', () => {
    it('retorna array vacío', () => {
      const refs = listDefinitions();
      expect(refs).toEqual([]);
    });
  });
});
