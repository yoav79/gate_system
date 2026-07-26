export type CheckStatus = 'PASS' | 'FAIL' | 'BLOCKED' | 'CHANGE_REQUIRED' | 'ERROR';

export interface GateCheckResult {
  status: CheckStatus;
  required: boolean;
}

export type GateDecision = 'CHANGE_REQUIRED' | 'FAIL' | 'BLOCKED' | 'PASS';

export function aggregateChecks(results: GateCheckResult[]): GateDecision {
  let hasFail = false;
  let hasBlocked = false;

  for (const check of results) {
    if (!check.required) {
      continue;
    }

    if (check.status === 'CHANGE_REQUIRED') {
      return 'CHANGE_REQUIRED';
    }

    if (check.status === 'FAIL' || check.status === 'ERROR') {
      hasFail = true;
    }

    if (check.status === 'BLOCKED') {
      hasBlocked = true;
    }
  }

  if (hasFail) {
    return 'FAIL';
  }

  if (hasBlocked) {
    return 'BLOCKED';
  }

  return 'PASS';
}
