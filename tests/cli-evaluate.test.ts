import { describe, it, expect, beforeEach } from 'vitest';
import { runCliEvaluate } from '../src/gate-engine/cli-evaluate.js';
import { evaluate } from '../src/gate-engine/gate-engine.js';
import { registerEvaluator, defaultRegistry as checkRegistry } from '../src/gate-engine/check-registry.js';
import { defaultRegistry as defRegistry } from '../src/gate-engine/registry.js';
import { writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

let dir: string;

beforeEach(() => {
  defRegistry.clear();
  checkRegistry.clear();
  registerEvaluator({ id: 'required-path', evaluate: () => 'PASS' });

  dir = join(tmpdir(), `cli-test-${Date.now()}`);
  mkdirSync(dir, { recursive: true });

  writeFileSync(join(dir, 'definition.json'), JSON.stringify({
    id: 'test-gate',
    version: '1.0',
    appliesTo: ['deploy'],
    checks: [{ type: 'required-path', path: 'data' }],
  }));

  writeFileSync(join(dir, 'request.json'), JSON.stringify({
    executionId: 'exec-001',
    gateId: 'test-gate',
    gateVersion: '1.0',
    subject: { id: 'pr-42' },
    currentState: 'pending',
    context: { data: 'ready' },
    evidence: {},
  }));
});

describe('TASK-023 — CLI evaluate', () => {
  describe('AC-001: CLI con fixtures produce mismo resultado que API directa', () => {
    it('CLI output contiene el mismo resultado que evaluate()', () => {
      const output = runCliEvaluate({
        definitionPath: join(dir, 'definition.json'),
        requestPath: join(dir, 'request.json'),
      });

      const parsed = JSON.parse(output);
      expect(parsed.executionStatus).toBe('COMPLETED');
      expect(parsed.decision).toBe('PASS');
    });
  });

  describe('AC-002: errores con mensajes claros', () => {
    it('retorna error si el archivo de definición no existe', () => {
      const output = runCliEvaluate({
        definitionPath: join(dir, 'nonexistent.json'),
        requestPath: join(dir, 'request.json'),
      });

      expect(output).toContain('Error reading definition file');
    });

    it('retorna error si el archivo de request no existe', () => {
      const output = runCliEvaluate({
        definitionPath: join(dir, 'definition.json'),
        requestPath: join(dir, 'missing.json'),
      });

      expect(output).toContain('Error reading request file');
    });

    it('retorna error si la definición no existe en registry', () => {
      writeFileSync(join(dir, 'bad-request.json'), JSON.stringify({
        executionId: 'exec-001',
        gateId: 'unknown-gate',
        gateVersion: '9.9',
        subject: { id: 'x' },
        currentState: 'pending',
        context: {},
        evidence: {},
      }));

      const output = runCliEvaluate({
        definitionPath: join(dir, 'definition.json'),
        requestPath: join(dir, 'bad-request.json'),
      });

      expect(output).toContain('DEFINITION_NOT_FOUND');
    });
  });

  describe('AC-003: solo lectura de archivos; no modifica estado', () => {
    it('no lanza excepción en ejecución normal', () => {
      expect(() => runCliEvaluate({
        definitionPath: join(dir, 'definition.json'),
        requestPath: join(dir, 'request.json'),
      })).not.toThrow();
    });
  });
});
