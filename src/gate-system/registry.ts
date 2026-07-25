export interface GateDefinition {
  id: string;
  version: string;
  checks?: unknown;
  [key: string]: unknown;
}

export interface GateDefinitionReference {
  id: string;
  version: string;
  description?: string;
}

class DefinitionRegistry {
  private readonly store = new Map<string, GateDefinition>();

  register(definition: GateDefinition): void {
    const key = `${definition.id}:${definition.version}`;
    if (this.store.has(key)) {
      throw new Error(
        `Gate definition '${definition.id}' version '${definition.version}' already registered`,
      );
    }
    this.store.set(key, Object.freeze({ ...definition }));
  }

  getDefinition(id: string, version: string): GateDefinition | undefined {
    return this.store.get(`${id}:${version}`);
  }

  listDefinitions(): GateDefinitionReference[] {
    const refs: GateDefinitionReference[] = [];
    for (const def of this.store.values()) {
      const desc = 'description' in def ? (def as Record<string, unknown>)['description'] : undefined;
      refs.push({
        id: def.id,
        version: def.version,
        description: typeof desc === 'string' ? desc : undefined,
      });
    }
    return refs;
  }

  clear(): void {
    this.store.clear();
  }
}

const defaultRegistry = new DefinitionRegistry();

export function registerDefinition(definition: GateDefinition): void {
  defaultRegistry.register(definition);
}

export function listDefinitions(): GateDefinitionReference[] {
  return defaultRegistry.listDefinitions();
}

export { DefinitionRegistry, defaultRegistry };
