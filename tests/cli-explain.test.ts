import { describe, it, expect, beforeEach } from 'vitest';
import { runCliExplain } from '../src/gate-engine/cli-explain.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

let dir: string;

beforeEach(() => {
  dir = join(tmpdir(), `cli-explain-${Date.now()}-${Math.random()}`);
  mkdirSync(dir, { recursive: true });
});

describe('TASK-025 — CLI explain', () => {
  describe('AC-001: explain(resultPath) → desglose de checks, decisiones y acciones', () => {
    it('muestra el desglose completo del resultado', () => {
      const result = {
        executionId: 'exec-001',
        executionStatus: 'COMPLETED',
        gate: 'deploy-gate',
        subject: { id: 'pr-42' },
        decision: 'PASS',
        checks: [
          { status: 'PASS', required: true },
          { status: 'FAIL', required: true },
        ],
        summary: { total: 2, passed: 1, failed: 1, blocked: 0, changeRequired: 0, errors: 0 },
        definitionHash: 'abc123',
        inputHash: 'def456',
      };

      writeFileSync(join(dir, 'result.json'), JSON.stringify(result));

      const output = runCliExplain({ resultPath: join(dir, 'result.json') });
      expect(output).toContain('deploy-gate');
      expect(output).toContain('PASS');
      expect(output).toContain('exec-001');
      expect(output).toContain('Checks (2)');
      expect(output).toContain('Definition Hash');
      expect(output).toContain('Input Hash');
    });
  });

  describe('AC-002: salida formateada y legible', () => {
    it('incluye separadores visuales', () => {
      writeFileSync(join(dir, 'simple.json'), JSON.stringify({
        executionId: 'e1',
        executionStatus: 'COMPLETED',
        gate: 'g1',
        subject: {},
        decision: 'PASS',
        checks: [],
        summary: { total: 0, passed: 0, failed: 0, blocked: 0, changeRequired: 0, errors: 0 },
      }));

      const output = runCliExplain({ resultPath: join(dir, 'simple.json') });
      expect(output).toContain('====');
    });

    it('retorna error para archivo inexistente', () => {
      const output = runCliExplain({ resultPath: join(dir, 'no-file.json') });
      expect(output).toContain('Error reading result file');
    });
  });
});
