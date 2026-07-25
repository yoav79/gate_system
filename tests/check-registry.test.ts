import { describe, it, expect } from 'vitest';
import { registerEvaluator, CheckRegistry, GateCheckEvaluator } from '../src/gate-system/check-registry.js';

function dummyEvaluator(id: string): GateCheckEvaluator {
  return { id, evaluate: () => 'PASS' as const };
}

describe('TASK-004 — registerEvaluator', () => {
  describe('AC-001: evaluador válido se registra y queda disponible', () => {
    it('registra un evaluador y lo recupera con get', () => {
      const registry = new CheckRegistry();
      registry.register(dummyEvaluator('required-path'));
      const retrieved = registry.get('required-path');
      expect(retrieved).toBeDefined();
      expect(retrieved!.id).toBe('required-path');
    });

    it('evaluador registrado ejecuta check correctamente', () => {
      const registry = new CheckRegistry();
      registry.register({ id: 'always-pass', evaluate: () => 'PASS' });
      const evaluator = registry.get('always-pass')!;
      expect(evaluator.evaluate({}, {})).toBe('PASS');
    });
  });

  describe('AC-002: evaluador con id existente produce error', () => {
    it('lanza error al registrar mismo id dos veces', () => {
      const registry = new CheckRegistry();
      registry.register(dummyEvaluator('test-eval'));
      expect(() => registry.register(dummyEvaluator('test-eval'))).toThrow('already registered');
    });
  });

  describe('AC-003: evaluador registrado puede ser recuperado para ejecutar checks', () => {
    it('recupera evaluador y ejecuta PASS', () => {
      const registry = new CheckRegistry();
      registry.register({ id: 'check-pass', evaluate: () => 'PASS' });
      const result = registry.get('check-pass')!.evaluate({ key: 'value' }, {});
      expect(result).toBe('PASS');
    });

    it('recupera evaluador y ejecuta FAIL', () => {
      const registry = new CheckRegistry();
      registry.register({ id: 'check-fail', evaluate: () => 'FAIL' });
      const result = registry.get('check-fail')!.evaluate({}, { data: 'x' });
      expect(result).toBe('FAIL');
    });

    it('recupera evaluador y ejecuta BLOCKED', () => {
      const registry = new CheckRegistry();
      registry.register({ id: 'check-blocked', evaluate: () => 'BLOCKED' });
      const result = registry.get('check-blocked')!.evaluate(null, undefined);
      expect(result).toBe('BLOCKED');
    });
  });

  describe('registerEvaluator pública usa CheckRegistry por defecto', () => {
    it('lanza error si está duplicado (integración)', () => {
      registerEvaluator(dummyEvaluator('public-eval'));
      expect(() => registerEvaluator(dummyEvaluator('public-eval'))).toThrow('already registered');
    });
  });
});
