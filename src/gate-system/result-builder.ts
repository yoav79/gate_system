import { canonicalStringify } from './canonical-json.js';
import { sha256Hash } from './hash.js';
import type { GateCheckResult, GateDecision } from './decision-aggregator.js';

export interface GateResultSummary {
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  changeRequired: number;
  errors: number;
}

export interface GateEvaluationResult {
  executionId: string;
  executionStatus: 'COMPLETED';
  gate: string;
  subject: unknown;
  decision: GateDecision;
  checks: GateCheckResult[];
  summary: GateResultSummary;
  definitionHash: string;
  inputHash: string;
}

export interface BuildResultParams {
  executionId: string;
  gate: string;
  subject: unknown;
  decision: GateDecision;
  checks: GateCheckResult[];
  definition: unknown;
  input: unknown;
}

export function buildSummary(checks: GateCheckResult[]): GateResultSummary {
  const summary: GateResultSummary = { total: 0, passed: 0, failed: 0, blocked: 0, changeRequired: 0, errors: 0 };
  for (const check of checks) {
    summary.total++;
    if (check.status === 'PASS') summary.passed++;
    else if (check.status === 'FAIL') summary.failed++;
    else if (check.status === 'BLOCKED') summary.blocked++;
    else if (check.status === 'CHANGE_REQUIRED') summary.changeRequired++;
    else if (check.status === 'ERROR') summary.errors++;
  }
  return summary;
}

export interface TransitionMap {
  onPass?: string;
  onFail?: string;
  onBlocked?: string;
  onChangeRequired?: string;
}

export function suggestTransition(
  decision: GateDecision,
  transitions: TransitionMap,
): string | null {
  switch (decision) {
    case 'PASS': return transitions.onPass ?? null;
    case 'FAIL': return transitions.onFail ?? null;
    case 'BLOCKED': return transitions.onBlocked ?? null;
    case 'CHANGE_REQUIRED': return transitions.onChangeRequired ?? null;
  }
}

export function buildResult(params: BuildResultParams): GateEvaluationResult {
  const definitionHash = sha256Hash(canonicalStringify(params.definition));
  const inputHash = sha256Hash(canonicalStringify(params.input));

  return {
    executionId: params.executionId,
    executionStatus: 'COMPLETED',
    gate: params.gate,
    subject: params.subject,
    decision: params.decision,
    checks: params.checks,
    summary: buildSummary(params.checks),
    definitionHash,
    inputHash,
  };
}
