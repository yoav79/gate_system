import { describe, it, expect, beforeEach } from 'vitest';
import { evaluate } from '../src/gate-engine/gate-engine.js';
import { registerDefinition, defaultRegistry as defRegistry } from '../src/gate-engine/registry.js';
import { registerEvaluator, CheckRegistry } from '../src/gate-engine/check-registry.js';
import { defaultRegistry as checkRegistry } from '../src/gate-engine/check-registry.js';

beforeEach(() => {
  defRegistry.clear();
  checkRegistry.clear();
});

function registerTestEvaluators(): void {
  registerEvaluator({
    id: 'required-path',
    evaluate: (ctx: unknown, ev: unknown) => {
      const c = ctx as Record<string, unknown>;
      return c && typeof c.data !== 'undefined' ? 'PASS' : 'FAIL';
    },
  });
  registerEvaluator({
    id: 'string-not-empty',
    evaluate: (_ctx: unknown, ev: unknown) => {
      const e = ev as Record<string, unknown>;
      return e && typeof e.name === 'string' && e.name.length > 0 ? 'PASS' : 'FAIL';
    },
  });
}

function registerTestGate(): void {
  registerDefinition({
    id: 'deploy-gate',
    version: '1.0',
    appliesTo: ['deploy'],
    checks: [
      { type: 'required-path', path: 'data', required: true },
      { type: 'string-not-empty', path: 'name', required: true },
    ],
  });
}

const validRequest = {
  executionId: 'exec-001',
  gateId: 'deploy-gate',
  gateVersion: '1.0',
  subject: { id: 'pr-42' },
  currentState: 'pending',
  context: { data: 'ready' },
  evidence: { name: 'test-suite' },
};

describe('TASK-018 — evaluate', () => {
  describe('AC-001: evaluate(requestVálido) → GateEvaluationResult con decision', () => {
    it('retorna resultado con decision PASS cuando todos los checks pasan', () => {
      registerTestEvaluators();
      registerTestGate();
      const result = evaluate(validRequest);

      if ('error' in result) {
        expect.fail('Expected success result, got error: ' + result.error.message);
      }
      expect(result.executionStatus).toBe('COMPLETED');
      expect(result.decision).toBe('PASS');
      expect(result.checks).toHaveLength(2);
    });

    it('retorna resultado con executionId correcto', () => {
      registerTestEvaluators();
      registerTestGate();
      const result = evaluate(validRequest);

      if ('error' in result) {
        expect.fail('Expected success result, got error: ' + result.error.message);
      }
      expect(result.executionId).toBe('exec-001');
    });
  });

  describe('AC-002: evaluate(requestInválido) → error sin ejecutar checks', () => {
    it('retorna error para request sin executionId', () => {
      const result = evaluate({ gateId: 'g1', gateVersion: '1.0', subject: { id: 'x' }, currentState: 'pending' });
      expect('error' in result).toBe(true);
      if ('error' in result) {
        expect(result.error.code).toBe('REQUEST_INVALID');
      }
    });

    it('retorna error cuando la definición no existe', () => {
      registerTestEvaluators();
      const result = evaluate(validRequest);
      expect('error' in result).toBe(true);
      if ('error' in result) {
        expect(result.error.code).toBe('DEFINITION_NOT_FOUND');
      }
    });
  });

  describe('AC-003: ejecuta todos los checks aunque algunos fallen', () => {
    it('retorna FAIL cuando un check falla', () => {
      registerTestEvaluators();
      registerTestGate();
      const result = evaluate({
        ...validRequest,
        context: {},
        evidence: { name: 'valid' },
      });

      if ('error' in result) {
        expect.fail('Expected success result, got error: ' + result.error.message);
      }
      expect(result.decision).toBe('FAIL');
      expect(result.checks).toHaveLength(2);
      expect(result.checks[0].status).toBe('FAIL');
      expect(result.checks[1].status).toBe('PASS');
    });

    it('todos los checks fallan y el resultado refleja todos', () => {
      registerTestEvaluators();
      registerTestGate();
      const result = evaluate({
        ...validRequest,
        context: {},
        evidence: {},
      });

      if ('error' in result) {
        expect.fail('Expected success result, got error: ' + result.error.message);
      }
      expect(result.decision).toBe('FAIL');
      expect(result.checks.every(c => c.status === 'FAIL')).toBe(true);
    });
  });

  describe('AC-004: no muta context ni evidence', () => {
    it('el objeto context original no se modifica', () => {
      registerTestEvaluators();
      registerTestGate();
      const context = Object.freeze({ data: 'ready' });
      const evidence = Object.freeze({ name: 'test' });
      const request = { ...validRequest, context, evidence };

      expect(() => evaluate(request)).not.toThrow();
    });
  });
});
