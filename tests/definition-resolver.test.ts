import { describe, it, expect, beforeEach } from 'vitest';
import { getDefinition, DefinitionNotFoundError } from '../src/gate-system/definition-resolver.js';
import { defaultRegistry } from '../src/gate-system/registry.js';

beforeEach(() => {
  defaultRegistry.clear();
});

describe('TASK-021 — getDefinition', () => {
  describe('AC-001: definición existente → GateDefinition', () => {
    it('retorna la definición para id + version exacta', () => {
      defaultRegistry.register({ id: 'my-gate', version: '1.0.0', appliesTo: ['deploy'] });
      const result = getDefinition('my-gate', '1.0.0');
      expect(result.id).toBe('my-gate');
      expect(result.version).toBe('1.0.0');
    });
  });

  describe('AC-002: definición inexistente → error DEFINITION_NOT_FOUND', () => {
    it('lanza error para id inexistente', () => {
      expect(() => getDefinition('unknown', '1.0')).toThrow(DefinitionNotFoundError);
    });

    it('lanza error para version inexistente de id existente', () => {
      defaultRegistry.register({ id: 'g1', version: '1.0', appliesTo: ['prod'] });
      expect(() => getDefinition('g1', '9.9')).toThrow(DefinitionNotFoundError);
    });

    it('el error tiene code DEFINITION_NOT_FOUND', () => {
      try {
        getDefinition('x', '1.0');
      } catch (e) {
        expect((e as DefinitionNotFoundError).code).toBe('DEFINITION_NOT_FOUND');
      }
    });
  });

  describe('AC-003: versión opcional → devuelve la más reciente', () => {
    it('sin versión devuelve la definición con mayor versión', () => {
      defaultRegistry.register({ id: 'g1', version: '1.0.0', appliesTo: ['dev'] });
      defaultRegistry.register({ id: 'g1', version: '2.0.0', appliesTo: ['prod'] });
      defaultRegistry.register({ id: 'g1', version: '1.5.0', appliesTo: ['staging'] });

      const result = getDefinition('g1');
      expect(result.version).toBe('2.0.0');
    });

    it('lanza error si no existe ninguna versión para el id', () => {
      expect(() => getDefinition('nonexistent')).toThrow(DefinitionNotFoundError);
    });

    it('funciona con una sola versión registrada', () => {
      defaultRegistry.register({ id: 'g1', version: '1.0', appliesTo: ['test'] });
      const result = getDefinition('g1');
      expect(result.version).toBe('1.0');
    });
  });
});
