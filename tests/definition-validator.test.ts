import { describe, it, expect } from 'vitest';
import { validateDefinition, DefinitionValidationError } from '../src/gate-engine/definition-validator.js';
import { CheckRegistry } from '../src/gate-engine/check-registry.js';

function createRegistry(): CheckRegistry {
  const registry = new CheckRegistry();
  registry.register({ id: 'required-path', evaluate: () => 'PASS' });
  return registry;
}

describe('TASK-019 — validateDefinition', () => {
  describe('AC-001: definición válida → GateDefinition tipada', () => {
    it('retorna un objeto con id y version', () => {
      const result = validateDefinition({
        id: 'test-gate',
        version: '1.0',
        appliesTo: ['deploy'],
        checks: [{ type: 'required-path', path: 'data' }],
      }, createRegistry());
      expect(result).toHaveProperty('id', 'test-gate');
      expect(result).toHaveProperty('version', '1.0');
    });

    it('acepta checks con evaluador registrado', () => {
      const result = validateDefinition({
        id: 'test-gate',
        version: '1.0',
        appliesTo: ['deploy'],
        checks: [{ type: 'required-path', path: 'data' }],
      }, createRegistry());
      expect(result.checks).toHaveLength(1);
    });

    it('acepta definición sin checks', () => {
      const input = { id: 'simple', version: '1.0', appliesTo: ['prod'] };
      const result = validateDefinition(input, createRegistry());
      expect(result.id).toBe('simple');
    });
  });

  describe('AC-002: definición inválida → error DEFINITION_INVALID', () => {
    it('rechaza null', () => {
      expect(() => validateDefinition(null)).toThrow(DefinitionValidationError);
    });

    it('rechaza número', () => {
      expect(() => validateDefinition(42)).toThrow(DefinitionValidationError);
    });

    it('rechaza string', () => {
      expect(() => validateDefinition('not-an-object')).toThrow(DefinitionValidationError);
    });

    it('rechaza definición sin id', () => {
      const input = { version: '1.0', appliesTo: ['deploy'] };
      expect(() => validateDefinition(input)).toThrow(DefinitionValidationError);
    });

    it('rechaza definición sin version', () => {
      const input = { id: 'g1', appliesTo: ['deploy'] };
      expect(() => validateDefinition(input)).toThrow(DefinitionValidationError);
    });

    it('el error tiene code DEFINITION_INVALID', () => {
      try {
        validateDefinition(null);
      } catch (e) {
        expect(e).toBeInstanceOf(DefinitionValidationError);
        expect((e as DefinitionValidationError).code).toBe('DEFINITION_INVALID');
      }
    });
  });

  describe('AC-003: rechaza id+version duplicados', () => {
    it('rechaza definición con id vacío', () => {
      const input = { id: '', version: '1.0', appliesTo: ['dev'] };
      expect(() => validateDefinition(input, createRegistry())).toThrow(DefinitionValidationError);
    });

    it('rechaza definición con version vacío', () => {
      const input = { id: 'g1', version: '', appliesTo: ['dev'] };
      expect(() => validateDefinition(input, createRegistry())).toThrow(DefinitionValidationError);
    });
  });

  describe('AC-004: rechaza appliesTo vacío', () => {
    it('rechaza appliesTo undefined', () => {
      const input = { id: 'g1', version: '1.0' };
      expect(() => validateDefinition(input)).toThrow(DefinitionValidationError);
    });

    it('rechaza appliesTo array vacío', () => {
      const input = { id: 'g1', version: '1.0', appliesTo: [] };
      expect(() => validateDefinition(input)).toThrow(DefinitionValidationError);
    });

    it('acepta appliesTo con valores', () => {
      const input = { id: 'g1', version: '1.0', appliesTo: ['production'] };
      const result = validateDefinition(input);
      expect(result.appliesTo).toEqual(['production']);
    });
  });

  describe('AC-005: rechaza evaluator no registrado', () => {
    it('rechaza check con evaluator no registrado', () => {
      const input = {
        id: 'g1',
        version: '1.0',
        appliesTo: ['staging'],
        checks: [{ type: 'nonexistent-evaluator', path: 'data' }],
      };

      expect(() => validateDefinition(input)).toThrow(/not registered/);
    });

    it('el mensaje incluye el nombre del evaluador', () => {
      const input = {
        id: 'g1',
        version: '1.0',
        appliesTo: ['staging'],
        checks: [{ type: 'missing-eval', path: 'x' }],
      };

      try {
        validateDefinition(input);
      } catch (e) {
        expect((e as DefinitionValidationError).message).toContain('missing-eval');
      }
    });
  });
});
