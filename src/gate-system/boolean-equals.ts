import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

export interface BooleanEqualsParams {
  path: string;
  expected: boolean;
}

export function validateParams(params: unknown): BooleanEqualsParams {
  if (typeof params !== 'object' || params === null) {
    throw new Error('Params must be an object');
  }
  const p = params as Record<string, unknown>;
  if (typeof p.path !== 'string' || p.path === '') {
    throw new Error('Params must include a non-empty "path" string');
  }
  if (typeof p.expected !== 'boolean') {
    throw new Error('Params must include an "expected" boolean');
  }
  return { path: p.path, expected: p.expected };
}

export function createBooleanEqualsEvaluator(params: BooleanEqualsParams): GateCheckEvaluator {
  return {
    id: 'boolean-equals',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const value = readPath(context, params.path);
      if (value === params.expected) {
        return 'PASS';
      }
      const evValue = readPath(evidence, params.path);
      if (evValue === params.expected) {
        return 'PASS';
      }
      return 'FAIL';
    },
  };
}
