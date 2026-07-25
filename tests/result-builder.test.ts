import { describe, it, expect } from 'vitest';
import { buildResult, buildSummary, suggestTransition } from '../src/gate-system/result-builder.js';
import type { GateCheckResult, GateDecision } from '../src/gate-system/decision-aggregator.js';

function makeChecks(...statuses: GateCheckResult['status'][]): GateCheckResult[] {
  return statuses.map((s) => ({ status: s, required: true }));
}

describe('TASK-015 — buildResult', () => {
  const definition = { id: 'test-gate', version: '1.0', checks: [{ type: 'required-path', path: 'data' }] };
  const input = { data: 'hello' };
  const checks = makeChecks('PASS');
  const decision: GateDecision = 'PASS';

  describe('AC-001: resultado incluye todos los campos obligatorios', () => {
    it('retorna todos los campos requeridos', () => {
      const result = buildResult({
        executionId: 'exec-001',
        gate: 'test-gate',
        subject: { id: 'sub-001' },
        decision,
        checks,
        definition,
        input,
      });

      expect(result).toHaveProperty('executionId', 'exec-001');
      expect(result).toHaveProperty('executionStatus', 'COMPLETED');
      expect(result).toHaveProperty('gate', 'test-gate');
      expect(result).toHaveProperty('subject');
      expect(result).toHaveProperty('decision', 'PASS');
      expect(result).toHaveProperty('checks');
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('definitionHash');
      expect(result).toHaveProperty('inputHash');
    });

    it('summary tiene todos los contadores', () => {
      const result = buildResult({
        executionId: 'exec-002',
        gate: 'gate-a',
        subject: null,
        decision: 'PASS',
        checks,
        definition,
        input,
      });

      expect(result.summary).toHaveProperty('total');
      expect(result.summary).toHaveProperty('passed');
      expect(result.summary).toHaveProperty('failed');
      expect(result.summary).toHaveProperty('blocked');
      expect(result.summary).toHaveProperty('changeRequired');
      expect(result.summary).toHaveProperty('errors');
    });
  });

  describe('AC-002: hashes calculados con SHA-256', () => {
    it('definitionHash es un hash SHA-256 válido', () => {
      const result = buildResult({
        executionId: 'exec-003',
        gate: 'gate-b',
        subject: null,
        decision: 'PASS',
        checks,
        definition: { id: 'g1' },
        input: {},
      });

      expect(result.definitionHash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('inputHash es un hash SHA-256 válido', () => {
      const result = buildResult({
        executionId: 'exec-004',
        gate: 'gate-c',
        subject: { id: 'x' },
        decision: 'PASS',
        checks,
        definition: {},
        input: { value: 42 },
      });

      expect(result.inputHash).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('AC-003: mismo input produce resultado idéntico (determinismo)', () => {
    it('3 ejecuciones con los mismos parámetros producen el mismo resultado', () => {
      const params = {
        executionId: 'exec-005',
        gate: 'gate-d',
        subject: { ref: 'abc' },
        decision: 'PASS' as GateDecision,
        checks,
        definition: { id: 'g1', version: '1' },
        input: { nested: { a: 1, b: 2 } },
      };

      const r1 = buildResult(params);
      const r2 = buildResult(params);
      const r3 = buildResult(params);

      expect(r1).toEqual(r2);
      expect(r2).toEqual(r3);
    });
  });

  describe('AC-004: no se mutan los objetos de entrada', () => {
    it('el objeto definition original no se modifica', () => {
      const original = { id: 'immutable', version: '1.0' };
      const frozen = Object.freeze({ ...original });

      expect(() => {
        buildResult({
          executionId: 'exec-006',
          gate: 'gate-e',
          subject: null,
          decision: 'PASS',
          checks,
          definition: frozen,
          input: {},
        });
      }).not.toThrow();
    });
  });

  describe('TASK-017 — suggestTransition', () => {
    const transitions = {
      onPass: 'deploy',
      onFail: 'rollback',
      onBlocked: 'wait',
      onChangeRequired: 'review',
    };

    describe('AC-001: PASS → onPass', () => {
      it('retorna onPass para PASS', () => {
        expect(suggestTransition('PASS', transitions)).toBe('deploy');
      });
    });

    describe('AC-002: FAIL → onFail', () => {
      it('retorna onFail para FAIL', () => {
        expect(suggestTransition('FAIL', transitions)).toBe('rollback');
      });
    });

    describe('AC-003: BLOCKED → onBlocked', () => {
      it('retorna onBlocked para BLOCKED', () => {
        expect(suggestTransition('BLOCKED', transitions)).toBe('wait');
      });
    });

    describe('AC-004: CHANGE_REQUIRED → onChangeRequired', () => {
      it('retorna onChangeRequired para CHANGE_REQUIRED', () => {
        expect(suggestTransition('CHANGE_REQUIRED', transitions)).toBe('review');
      });
    });

    describe('AC-005: no se ejecuta la transición, solo se sugiere', () => {
      it('retorna null si la transición no está definida', () => {
        expect(suggestTransition('PASS', {})).toBeNull();
      });

      it('no modifica el objeto de transiciones', () => {
        const frozen = Object.freeze({ onPass: 'continue' });
        expect(() => suggestTransition('PASS', frozen)).not.toThrow();
      });
    });
  });

  describe('buildSummary', () => {
    it('cuenta correctamente los resultados', () => {
      const mixed = makeChecks('PASS', 'FAIL', 'BLOCKED', 'CHANGE_REQUIRED', 'PASS', 'FAIL');
      const summary = buildSummary(mixed);

      expect(summary.total).toBe(6);
      expect(summary.passed).toBe(2);
      expect(summary.failed).toBe(2);
      expect(summary.blocked).toBe(1);
      expect(summary.changeRequired).toBe(1);
      expect(summary.errors).toBe(0);
    });

    it('retorna ceros para array vacío', () => {
      const summary = buildSummary([]);
      expect(summary).toEqual({ total: 0, passed: 0, failed: 0, blocked: 0, changeRequired: 0, errors: 0 });
    });

    it('cuenta errores correctamente', () => {
      const withErrors = makeChecks('PASS', 'ERROR', 'ERROR', 'FAIL');
      const summary = buildSummary(withErrors);
      expect(summary.errors).toBe(2);
    });
  });
});
