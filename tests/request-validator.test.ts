import { describe, it, expect } from 'vitest';
import { validateRequest, RequestValidationError } from '../src/gate-system/request-validator.js';

const validRequest = {
  executionId: 'exec-001',
  gateId: 'deploy-gate',
  gateVersion: '1.0',
  subject: { id: 'pr-42', type: 'pull_request' },
  currentState: 'pending',
  context: { branch: 'main' },
  evidence: { test: 'passed' },
};

describe('TASK-020 — validateRequest', () => {
  describe('AC-001: request válido → GateEvaluationRequest tipada', () => {
    it('retorna un objeto con executionId', () => {
      const result = validateRequest(validRequest);
      expect(result).toHaveProperty('executionId', 'exec-001');
    });

    it('retorna subject con id', () => {
      const result = validateRequest(validRequest);
      expect(result.subject).toHaveProperty('id', 'pr-42');
    });
  });

  describe('AC-002: request inválido → error REQUEST_INVALID', () => {
    it('rechaza null', () => {
      expect(() => validateRequest(null)).toThrow(RequestValidationError);
    });

    it('rechaza número', () => {
      expect(() => validateRequest(123)).toThrow(RequestValidationError);
    });

    it('el error tiene code REQUEST_INVALID', () => {
      try {
        validateRequest(null);
      } catch (e) {
        expect((e as RequestValidationError).code).toBe('REQUEST_INVALID');
      }
    });
  });

  describe('AC-003: rechaza executionId vacío', () => {
    it('rechaza executionId ausente', () => {
      const { executionId: _, ...rest } = validRequest;
      expect(() => validateRequest(rest)).toThrow(RequestValidationError);
    });

    it('rechaza executionId string vacío', () => {
      const req = { ...validRequest, executionId: '' };
      expect(() => validateRequest(req)).toThrow(RequestValidationError);
    });
  });

  describe('AC-004: rechaza subject.id vacío', () => {
    it('rechaza subject sin id', () => {
      const req = { ...validRequest, subject: { type: 'pr' } };
      expect(() => validateRequest(req)).toThrow(RequestValidationError);
    });

    it('rechaza subject.id string vacío', () => {
      const req = { ...validRequest, subject: { id: '' } };
      expect(() => validateRequest(req)).toThrow(RequestValidationError);
    });
  });

  describe('AC-005: rechaza currentState no permitido', () => {
    it('rechaza currentState inválido', () => {
      const req = { ...validRequest, currentState: 'invalid-state' };
      expect(() => validateRequest(req)).toThrow(RequestValidationError);
    });

    it('rechaza currentState vacío', () => {
      const req = { ...validRequest, currentState: '' };
      expect(() => validateRequest(req)).toThrow(RequestValidationError);
    });

    it('acepta estados permitidos', () => {
      for (const state of ['pending', 'running', 'completed', 'failed', 'skipped']) {
        const req = { ...validRequest, currentState: state };
        const result = validateRequest(req);
        expect(result.currentState).toBe(state);
      }
    });
  });
});
