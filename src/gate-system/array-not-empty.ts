import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

export interface ArrayNotEmptyParams {
  path: string;
}

export function validateParams(params: unknown): ArrayNotEmptyParams {
  if (typeof params !== 'object' || params === null) {
    throw new Error('Params must be an object');
  }
  const p = params as Record<string, unknown>;
  if (typeof p.path !== 'string' || p.path === '') {
    throw new Error('Params must include a non-empty "path" string');
  }
  return { path: p.path };
}

export function createArrayNotEmptyEvaluator(params: ArrayNotEmptyParams): GateCheckEvaluator {
  return {
    id: 'array-not-empty',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const value = readPath(context, params.path);
      if (Array.isArray(value) && value.length > 0) {
        return 'PASS';
      }
      const evValue = readPath(evidence, params.path);
      if (Array.isArray(evValue) && evValue.length > 0) {
        return 'PASS';
      }
      return 'FAIL';
    },
  };
}
