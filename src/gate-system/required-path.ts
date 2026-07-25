import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

export interface RequiredPathParams {
  path: string;
}

export function validateParams(params: unknown): RequiredPathParams {
  if (typeof params !== 'object' || params === null) {
    throw new Error('Params must be an object');
  }
  const p = params as Record<string, unknown>;
  if (typeof p.path !== 'string' || p.path === '') {
    throw new Error('Params must include a non-empty "path" string');
  }
  return { path: p.path };
}

export function createRequiredPathEvaluator(params: RequiredPathParams): GateCheckEvaluator {
  return {
    id: 'required-path',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const value = readPath(context, params.path);
      if (value !== undefined) {
        return 'PASS';
      }
      const evValue = readPath(evidence, params.path);
      return evValue !== undefined ? 'PASS' : 'FAIL';
    },
  };
}
