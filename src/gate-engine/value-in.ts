import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

export interface ValueInParams {
  path: string;
  allowed: unknown[];
}

export function validateParams(params: unknown): ValueInParams {
  if (typeof params !== 'object' || params === null) {
    throw new Error('Params must be an object');
  }
  const p = params as Record<string, unknown>;
  if (typeof p.path !== 'string' || p.path === '') {
    throw new Error('Params must include a non-empty "path" string');
  }
  if (!Array.isArray(p.allowed)) {
    throw new Error('Params must include an "allowed" array');
  }
  return { path: p.path, allowed: p.allowed };
}

export function createValueInEvaluator(params: ValueInParams): GateCheckEvaluator {
  return {
    id: 'value-in',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const value = readPath(context, params.path);
      if (params.allowed.includes(value)) {
        return 'PASS';
      }
      const evValue = readPath(evidence, params.path);
      return params.allowed.includes(evValue) ? 'PASS' : 'FAIL';
    },
  };
}
