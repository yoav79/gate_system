import { describe, it, expect } from 'vitest';
import { handleEngineError, handleEngineErrorWithCode } from '../src/gate-engine/engine-error-handler.js';

describe('TASK-008 — handleEngineError', () => {
  describe('AC-001: executionStatus ERROR', () => {
    it('retorna executionStatus ERROR', () => {
      const result = handleEngineError('DEFINITION_NOT_FOUND', 'test');
      expect(result.executionStatus).toBe('ERROR');
    });
  });

  describe('AC-002: decision null', () => {
    it('retorna decision null', () => {
      const result = handleEngineError('REQUEST_INVALID', 'test');
      expect(result.decision).toBeNull();
    });
  });

  describe('AC-003: incluye código y mensaje descriptivo', () => {
    it('incluye código DEFINITION_NOT_FOUND y mensaje', () => {
      const result = handleEngineError('DEFINITION_NOT_FOUND', 'Gate "test" not found');
      expect(result.error.code).toBe('DEFINITION_NOT_FOUND');
      expect(result.error.message).toBe('Gate "test" not found');
    });

    it('incluye código REQUEST_INVALID y mensaje', () => {
      const result = handleEngineError('REQUEST_INVALID', 'Missing required field');
      expect(result.error.code).toBe('REQUEST_INVALID');
      expect(result.error.message).toBe('Missing required field');
    });

    it('incluye código EVALUATOR_NOT_REGISTERED y mensaje', () => {
      const result = handleEngineError('EVALUATOR_NOT_REGISTERED', 'Evaluator "x" not found');
      expect(result.error.code).toBe('EVALUATOR_NOT_REGISTERED');
      expect(result.error.message).toBe('Evaluator "x" not found');
    });
  });

  describe('AC-004: fail closed', () => {
    it('no permite avance (executionStatus ERROR, decision null)', () => {
      const result = handleEngineError('DEFINITION_NOT_FOUND', 'error');
      expect(result.executionStatus).toBe('ERROR');
      expect(result.decision).toBeNull();
      expect(result.error).toBeDefined();
    });
  });

  describe('handleEngineErrorWithCode usa mensajes por defecto', () => {
    it('DEFINITION_NOT_FOUND con mensaje por defecto', () => {
      const result = handleEngineErrorWithCode('DEFINITION_NOT_FOUND');
      expect(result.error.message).toBe('Gate definition not found');
    });

    it('REQUEST_INVALID con mensaje por defecto', () => {
      const result = handleEngineErrorWithCode('REQUEST_INVALID');
      expect(result.error.message).toBe('Invalid gate evaluation request');
    });

    it('EVALUATOR_NOT_REGISTERED con mensaje por defecto', () => {
      const result = handleEngineErrorWithCode('EVALUATOR_NOT_REGISTERED');
      expect(result.error.message).toBe('Evaluator not registered in CheckRegistry');
    });
  });
});
