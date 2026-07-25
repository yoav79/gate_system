const EVAL_PATTERNS = [
  /\beval\s*\(/,
  /\bFunction\s*\(/,
  /\bsetTimeout\s*\(/,
  /\bsetInterval\s*\(/,
  /\bnew\s+Function\s*\(/,
];

function scanValue(value: unknown, path: string): string[] {
  const results: string[] = [];

  if (typeof value === 'string') {
    for (const pattern of EVAL_PATTERNS) {
      if (pattern.test(value)) {
        results.push(`Field '${path}' contains a potentially unsafe expression`);
        break;
      }
    }
  } else if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      results.push(...scanValue(value[i], `${path}[${i}]`));
    }
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      results.push(...scanValue(val, `${path}.${key}`));
    }
  }

  return results;
}

export class EvalInDefinitionError extends Error {
  code = 'DEFINITION_INVALID' as const;
  constructor(issues: string[]) {
    super(`Definition contains unsafe expressions:\n${issues.map(i => `  - ${i}`).join('\n')}`);
    this.name = 'EvalInDefinitionError';
  }
}

export function blockEvalInDefinition(definition: unknown): void {
  const issues = scanValue(definition, 'definition');
  if (issues.length > 0) {
    throw new EvalInDefinitionError(issues);
  }
}
