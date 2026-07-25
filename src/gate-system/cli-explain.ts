import { readFileSync } from 'node:fs';

export interface CliExplainParams {
  resultPath: string;
}

function formatResult(result: Record<string, unknown>): string {
  const lines: string[] = [];

  lines.push('='.repeat(50));
  lines.push(`Gate Evaluation Result: ${result.gate ?? 'unknown'}`);
  lines.push('='.repeat(50));
  lines.push('');
  lines.push(`  Execution ID:     ${result.executionId ?? 'N/A'}`);
  lines.push(`  Status:           ${result.executionStatus ?? 'N/A'}`);
  lines.push(`  Decision:         ${result.decision ?? 'N/A'}`);
  lines.push(`  Subject:          ${JSON.stringify(result.subject)}`);
  lines.push('');

  const summary = result.summary as Record<string, unknown> | undefined;
  if (summary) {
    lines.push(`  Summary:`);
    lines.push(`    Total:            ${summary.total ?? 0}`);
    lines.push(`    Passed:           ${summary.passed ?? 0}`);
    lines.push(`    Failed:           ${summary.failed ?? 0}`);
    lines.push(`    Blocked:          ${summary.blocked ?? 0}`);
    lines.push(`    Change Required:  ${summary.changeRequired ?? 0}`);
    lines.push(`    Errors:           ${summary.errors ?? 0}`);
    lines.push('');
  }

  const checks = result.checks as Array<Record<string, unknown>> | undefined;
  if (checks && checks.length > 0) {
    lines.push(`  Checks (${checks.length}):`);
    lines.push(`  ${'-'.repeat(40)}`);
    for (let i = 0; i < checks.length; i++) {
      const c = checks[i];
      lines.push(`  [${i + 1}] Status:   ${c.status ?? 'unknown'}`);
      lines.push(`      Required: ${c.required ?? true}`);
      lines.push('');
    }
  }

  if (result.definitionHash) {
    lines.push(`  Definition Hash:  ${result.definitionHash}`);
  }
  if (result.inputHash) {
    lines.push(`  Input Hash:       ${result.inputHash}`);
  }
  lines.push('');
  lines.push('='.repeat(50));

  return lines.join('\n');
}

export function runCliExplain(params: CliExplainParams): string {
  let result: unknown;

  try {
    const content = readFileSync(params.resultPath, 'utf8');
    result = JSON.parse(content);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return `Error reading result file: ${msg}`;
  }

  if (typeof result !== 'object' || result === null) {
    return 'Result must be a JSON object';
  }

  return formatResult(result as Record<string, unknown>);
}
