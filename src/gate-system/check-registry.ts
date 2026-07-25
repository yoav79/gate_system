export type CheckResult = 'PASS' | 'FAIL' | 'BLOCKED';

export interface GateCheckEvaluator {
  id: string;
  evaluate: (context: unknown, evidence: unknown) => CheckResult;
}

class CheckRegistry {
  private readonly store = new Map<string, GateCheckEvaluator>();

  register(evaluator: GateCheckEvaluator): void {
    if (this.store.has(evaluator.id)) {
      throw new Error(`Evaluator '${evaluator.id}' already registered`);
    }
    this.store.set(evaluator.id, evaluator);
  }

  get(id: string): GateCheckEvaluator | undefined {
    return this.store.get(id);
  }

  clear(): void {
    this.store.clear();
  }
}

const defaultRegistry = new CheckRegistry();

export function registerEvaluator(evaluator: GateCheckEvaluator): void {
  defaultRegistry.register(evaluator);
}

export { CheckRegistry, defaultRegistry };
