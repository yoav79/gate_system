import { validateRequest } from './request-validator.js';
import type { GateEvaluationRequest } from './request-validator.js';
import { defaultRegistry as definitionRegistry } from './registry.js';
import { defaultRegistry as checkRegistry } from './check-registry.js';
import { aggregateChecks } from './decision-aggregator.js';
import type { GateCheckResult } from './decision-aggregator.js';
import { buildResult } from './result-builder.js';
import type { GateEvaluationResult } from './result-builder.js';
import { handleEngineError } from './engine-error-handler.js';
import type { GateErrorResult } from './engine-error-handler.js';

export type EvaluateResult = GateEvaluationResult | GateErrorResult;

export function evaluate(input: unknown): EvaluateResult {
  let request: GateEvaluationRequest;
  try {
    request = validateRequest(input);
  } catch (e) {
    return handleEngineError('REQUEST_INVALID', (e as Error).message);
  }

  const definition = definitionRegistry.getDefinition(request.gateId, request.gateVersion);
  if (!definition) {
    return handleEngineError(
      'DEFINITION_NOT_FOUND',
      `Gate definition '${request.gateId}' version '${request.gateVersion}' not found`,
    );
  }

  const checks = definition.checks as Array<Record<string, unknown>> | undefined;
  const results: GateCheckResult[] = [];

  if (Array.isArray(checks)) {
    for (const check of checks) {
      const evaluator = checkRegistry.get(check.type as string);
      if (!evaluator) {
        results.push({ status: 'ERROR', required: check.required !== false });
        continue;
      }
      try {
        const status = evaluator.evaluate(request.context, request.evidence);
        results.push({ status, required: check.required !== false });
      } catch {
        results.push({ status: 'ERROR', required: check.required !== false });
      }
    }
  }

  const decision = aggregateChecks(results);

  return buildResult({
    executionId: request.executionId,
    gate: request.gateId,
    subject: request.subject,
    decision,
    checks: results,
    definition,
    input: request,
  });
}
