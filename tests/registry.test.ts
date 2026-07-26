import { describe, it, expect } from 'vitest';
import { registerDefinition, DefinitionRegistry } from '../src/gate-engine/registry.js';

describe('TASK-003 — registerDefinition', () => {
  describe('AC-001: definición válida se registra y queda disponible para consulta', () => {
    it('registra una definición y la recupera con getDefinition', () => {
      const registry = new DefinitionRegistry();
      const def = { id: 'test-gate', version: '1.0.0', checks: [] };
      registry.register(def);
      const retrieved = registry.getDefinition('test-gate', '1.0.0');
      expect(retrieved).toBeDefined();
      expect(retrieved!.id).toBe('test-gate');
      expect(retrieved!.version).toBe('1.0.0');
    });
  });

  describe('AC-002: definición con id+version duplicada produce error', () => {
    it('lanza error al registrar mismo id y version dos veces', () => {
      const registry = new DefinitionRegistry();
      const def = { id: 'dup-gate', version: '1.0.0' };
      registry.register(def);
      expect(() => registry.register(def)).toThrow('already registered');
    });

    it('permite registrar mismo id con version diferente', () => {
      const registry = new DefinitionRegistry();
      registry.register({ id: 'multi', version: '1.0.0' });
      registry.register({ id: 'multi', version: '2.0.0' });
      const refs = registry.listDefinitions();
      expect(refs).toHaveLength(2);
    });
  });

  describe('AC-003: definiciones registradas son inmutables', () => {
    it('no muta el objeto original al registrarlo', () => {
      const registry = new DefinitionRegistry();
      const original = { id: 'immutable-test', version: '1.0.0', checks: ['a'] };
      registry.register(original);
      original.checks = ['b'];
      const retrieved = registry.getDefinition('immutable-test', '1.0.0');
      expect(retrieved!.checks).toEqual(['a']);
    });

    it('Object.freeze previene modificación de la definición registrada', () => {
      const registry = new DefinitionRegistry();
      const def = { id: 'frozen', version: '1.0.0' };
      registry.register(def);
      const retrieved = registry.getDefinition('frozen', '1.0.0')!;
      expect(Object.isFrozen(retrieved)).toBe(true);
    });
  });

  describe('AC-004: listDefinitions retorna todas las definiciones registradas', () => {
    it('retorna lista vacía cuando no hay definiciones', () => {
      const registry = new DefinitionRegistry();
      expect(registry.listDefinitions()).toEqual([]);
    });

    it('retorna todas las definiciones registradas', () => {
      const registry = new DefinitionRegistry();
      registry.register({ id: 'gate-a', version: '1.0.0' });
      registry.register({ id: 'gate-b', version: '1.0.0' });
      registry.register({ id: 'gate-a', version: '2.0.0' });
      const refs = registry.listDefinitions();
      expect(refs).toHaveLength(3);
      expect(refs).toContainEqual({ id: 'gate-a', version: '1.0.0' });
      expect(refs).toContainEqual({ id: 'gate-b', version: '1.0.0' });
      expect(refs).toContainEqual({ id: 'gate-a', version: '2.0.0' });
    });
  });

  describe('registerDefinition pública usa registry por defecto', () => {
    it('lanza error si está duplicada (integración)', () => {
      registerDefinition({ id: 'public-test', version: '1.0.0' });
      expect(() => registerDefinition({ id: 'public-test', version: '1.0.0' })).toThrow(
        'already registered',
      );
    });
  });
});
