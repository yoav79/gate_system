import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

export interface StringNotEmptyParams {
  path: string;
}

export function validateParams(params: unknown): StringNotEmptyParams {
  if (typeof params !== 'object' || params === null) {
    throw new Error('Params must be an object');
  }
  const p = params as Record<string, unknown>;
  if (typeof p.path !== 'string' || p.path === '') {
    throw new Error('Params must include a non-empty "path" string');
  }
  return { path: p.path };
}

export function createStringNotEmptyEvaluator(params: StringNotEmptyParams): GateCheckEvaluator {
  return {
    id: 'string-not-empty',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const value = readPath(context, params.path);
      if (typeof value === 'string' && value.length > 0) {
        return 'PASS';
      }
      const evValue = readPath(evidence, params.path);
      if (typeof evValue === 'string' && evValue.length > 0) {
        return 'PASS';
      }
      return 'FAIL';
    },
  };
}
