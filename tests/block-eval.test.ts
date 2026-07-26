import { describe, it, expect } from 'vitest';
import { blockEvalInDefinition, EvalInDefinitionError } from '../src/gate-engine/block-eval.js';

describe('TASK-026 — blockEvalInDefinition', () => {
  describe('AC-001: definición con eval → error DEFINITION_INVALID', () => {
    it('rechaza definición con eval() en string', () => {
      const def = { id: 'g1', version: '1.0', checks: [{ type: 'custom', fn: 'eval("dangerous")' }] };
      expect(() => blockEvalInDefinition(def)).toThrow(EvalInDefinitionError);
    });

    it('rechaza definición con eval anidado', () => {
      const def = { id: 'g1', version: '1.0', config: { script: 'eval(x)' } };
      expect(() => blockEvalInDefinition(def)).toThrow(EvalInDefinitionError);
    });

    it('el error tiene code DEFINITION_INVALID', () => {
      try {
        blockEvalInDefinition({ id: 'g1', code: 'eval(1)' });
      } catch (e) {
        expect((e as EvalInDefinitionError).code).toBe('DEFINITION_INVALID');
      }
    });
  });

  describe('AC-002: definición con función dinámica → error', () => {
    it('rechaza Function()', () => {
      const def = { id: 'g1', handler: 'Function("return 1")' };
      expect(() => blockEvalInDefinition(def)).toThrow(EvalInDefinitionError);
    });

    it('acepta definición segura sin eval ni Function', () => {
      const def = {
        id: 'safe-gate',
        version: '1.0',
        appliesTo: ['deploy'],
        checks: [{ type: 'required-path', path: 'data' }],
      };
      expect(() => blockEvalInDefinition(def)).not.toThrow();
    });

    it('acepta definición vacía', () => {
      expect(() => blockEvalInDefinition({})).not.toThrow();
    });
  });
});
