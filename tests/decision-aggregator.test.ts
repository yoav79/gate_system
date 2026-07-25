import { describe, it, expect } from 'vitest';
import { aggregateChecks, GateCheckResult } from '../src/gate-system/decision-aggregator.js';

function result(status: GateCheckResult['status'], required = true): GateCheckResult {
  return { status, required };
}

describe('TASK-007 — aggregateChecks', () => {
  describe('AC-001: CHANGE_REQUIRED produce gate CHANGE_REQUIRED', () => {
    it('un check required con CHANGE_REQUIRED devuelve CHANGE_REQUIRED', () => {
      const checks = [result('PASS'), result('CHANGE_REQUIRED'), result('PASS')];
      expect(aggregateChecks(checks)).toBe('CHANGE_REQUIRED');
    });

    it('CHANGE_REQUIRED tiene máxima precedencia sobre FAIL', () => {
      const checks = [result('FAIL'), result('CHANGE_REQUIRED')];
      expect(aggregateChecks(checks)).toBe('CHANGE_REQUIRED');
    });
  });

  describe('AC-002: FAIL o ERROR producen gate FAIL', () => {
    it('un check required con FAIL devuelve FAIL', () => {
      const checks = [result('PASS'), result('PASS'), result('FAIL')];
      expect(aggregateChecks(checks)).toBe('FAIL');
    });

    it('un check required con ERROR devuelve FAIL', () => {
      const checks = [result('PASS'), result('ERROR')];
      expect(aggregateChecks(checks)).toBe('FAIL');
    });

    it('FAIL tiene precedencia sobre BLOCKED', () => {
      const checks = [result('BLOCKED'), result('FAIL')];
      expect(aggregateChecks(checks)).toBe('FAIL');
    });
  });

  describe('AC-003: BLOCKED produce gate BLOCKED', () => {
    it('un check required con BLOCKED devuelve BLOCKED', () => {
      const checks = [result('PASS'), result('BLOCKED')];
      expect(aggregateChecks(checks)).toBe('BLOCKED');
    });
  });

  describe('AC-004: todos PASS producen gate PASS', () => {
    it('todos los checks required PASS devuelve PASS', () => {
      const checks = [result('PASS'), result('PASS')];
      expect(aggregateChecks(checks)).toBe('PASS');
    });

    it('array vacío devuelve PASS', () => {
      expect(aggregateChecks([])).toBe('PASS');
    });
  });

  describe('AC-005: checks opcionales no degradan la decisión', () => {
    it('check opcional con FAIL no afecta decisión PASS', () => {
      const checks = [result('PASS'), result('FAIL', false)];
      expect(aggregateChecks(checks)).toBe('PASS');
    });

    it('check opcional con CHANGE_REQUIRED no afecta decisión PASS', () => {
      const checks = [result('PASS'), result('CHANGE_REQUIRED', false)];
      expect(aggregateChecks(checks)).toBe('PASS');
    });

    it('check opcional con BLOCKED no afecta decisión PASS', () => {
      const checks = [result('PASS'), result('BLOCKED', false)];
      expect(aggregateChecks(checks)).toBe('PASS');
    });

    it('check opcional con FAIL no cambia BLOCKED a FAIL', () => {
      const checks = [result('BLOCKED'), result('FAIL', false)];
      expect(aggregateChecks(checks)).toBe('BLOCKED');
    });
  });

  describe('AC-006: orden de evaluación estable', () => {
    it('mismos checks producen mismo resultado en cada llamada', () => {
      const checks = [result('PASS'), result('FAIL'), result('PASS')];
      const first = aggregateChecks(checks);
      const second = aggregateChecks(checks);
      expect(first).toBe(second);
    });
  });
});
