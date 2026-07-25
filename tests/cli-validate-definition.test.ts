import { describe, it, expect, beforeEach } from 'vitest';
import { runCliValidateDefinition } from '../src/gate-system/cli-validate-definition.js';
import { registerEvaluator, defaultRegistry as checkRegistry } from '../src/gate-system/check-registry.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

let dir: string;

beforeEach(() => {
  checkRegistry.clear();
  registerEvaluator({ id: 'required-path', evaluate: () => 'PASS' });

  dir = join(tmpdir(), `cli-val-def-${Date.now()}-${Math.random()}`);
  mkdirSync(dir, { recursive: true });
});

describe('TASK-024 — CLI validate-definition', () => {
  describe('AC-001: definición válida → mensaje de éxito', () => {
    it('retorna mensaje de éxito para definición válida', () => {
      writeFileSync(join(dir, 'valid.json'), JSON.stringify({
        id: 'test-gate',
        version: '1.0',
        appliesTo: ['deploy'],
        checks: [{ type: 'required-path', path: 'data' }],
      }));

      const output = runCliValidateDefinition({ definitionPath: join(dir, 'valid.json') });
      expect(output).toContain('is valid');
    });
  });

  describe('AC-002: definición inválida → error descriptivo', () => {
    it('retorna error para archivo inexistente', () => {
      const output = runCliValidateDefinition({ definitionPath: join(dir, 'no-file.json') });
      expect(output).toContain('Error reading definition file');
    });

    it('retorna error para JSON inválido', () => {
      writeFileSync(join(dir, 'bad.json'), '{invalid json}');
      const output = runCliValidateDefinition({ definitionPath: join(dir, 'bad.json') });
      expect(output).toContain('Error reading definition file');
    });

    it('retorna error para definición sin id', () => {
      writeFileSync(join(dir, 'no-id.json'), JSON.stringify({
        version: '1.0',
        appliesTo: ['deploy'],
      }));

      const output = runCliValidateDefinition({ definitionPath: join(dir, 'no-id.json') });
      expect(output).toContain('Definition invalid');
    });
  });
});
