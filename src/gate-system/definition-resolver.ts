import { defaultRegistry } from './registry.js';
import type { GateDefinition } from './registry.js';

export class DefinitionNotFoundError extends Error {
  code = 'DEFINITION_NOT_FOUND' as const;
  constructor(message: string) {
    super(message);
    this.name = 'DefinitionNotFoundError';
  }
}

function parseVersion(v: string): number[] {
  return v.split('.').map(Number);
}

function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na - nb;
  }
  return 0;
}

export function getDefinition(id: string, version?: string): GateDefinition {
  if (version) {
    const def = defaultRegistry.getDefinition(id, version);
    if (!def) {
      throw new DefinitionNotFoundError(
        `Gate definition '${id}' version '${version}' not found`,
      );
    }
    return def;
  }

  const allRefs = defaultRegistry.listDefinitions();
  const matches = allRefs.filter(r => r.id === id);

  if (matches.length === 0) {
    throw new DefinitionNotFoundError(`Gate definition '${id}' not found`);
  }

  matches.sort((a, b) => compareVersions(b.version, a.version));
  const latest = defaultRegistry.getDefinition(id, matches[0].version);
  if (!latest) {
    throw new DefinitionNotFoundError(`Gate definition '${id}' not found`);
  }
  return latest;
}
