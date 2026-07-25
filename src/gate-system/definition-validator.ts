import type { GateDefinition } from './registry.js';
import { defaultRegistry } from './check-registry.js';
import type { CheckRegistry } from './check-registry.js';

export class DefinitionValidationError extends Error {
  code = 'DEFINITION_INVALID' as const;
  constructor(message: string) {
    super(message);
    this.name = 'DefinitionValidationError';
  }
}

export function validateDefinition(
  input: unknown,
  registry: CheckRegistry = defaultRegistry,
): GateDefinition {
  if (typeof input !== 'object' || input === null) {
    throw new DefinitionValidationError('Definition must be an object');
  }

  const def = input as Record<string, unknown>;

  if (typeof def.id !== 'string' || def.id === '') {
    throw new DefinitionValidationError('Definition must have a non-empty "id" string');
  }

  if (typeof def.version !== 'string' || def.version === '') {
    throw new DefinitionValidationError('Definition must have a non-empty "version" string');
  }

  if (!def.appliesTo) {
    throw new DefinitionValidationError('Definition must have a non-empty "appliesTo"');
  }

  if (Array.isArray(def.appliesTo) && def.appliesTo.length === 0) {
    throw new DefinitionValidationError('"appliesTo" must not be an empty array');
  }

  if (def.checks !== undefined) {
    if (!Array.isArray(def.checks)) {
      throw new DefinitionValidationError('"checks" must be an array');
    }

    for (const check of def.checks) {
      if (typeof check !== 'object' || check === null) {
        throw new DefinitionValidationError('Each check must be an object');
      }

      const checkObj = check as Record<string, unknown>;
      if (typeof checkObj.type !== 'string' || checkObj.type === '') {
        throw new DefinitionValidationError('Each check must have a non-empty "type" string');
      }

      if (!registry.get(checkObj.type)) {
        throw new DefinitionValidationError(
          `Evaluator '${checkObj.type}' is not registered in CheckRegistry`,
        );
      }
    }
  }

  return {
    id: def.id as string,
    version: def.version as string,
    appliesTo: def.appliesTo,
    checks: def.checks as GateDefinition['checks'],
  };
}
