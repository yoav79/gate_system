import { readFileSync } from 'node:fs';
import { registerDefinition } from './registry.js';
import { evaluate } from './gate-engine.js';

export interface CliEvaluateParams {
  definitionPath: string;
  requestPath: string;
}

export function runCliEvaluate(params: CliEvaluateParams): string {
  let definition: unknown;
  let request: unknown;

  try {
    const defContent = readFileSync(params.definitionPath, 'utf8');
    definition = JSON.parse(defContent);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return `Error reading definition file: ${msg}`;
  }

  try {
    const reqContent = readFileSync(params.requestPath, 'utf8');
    request = JSON.parse(reqContent);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return `Error reading request file: ${msg}`;
  }

  try {
    registerDefinition(definition as { id: string; version: string });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return `Error registering definition: ${msg}`;
  }

  const result = evaluate(request);

  if ('error' in result) {
    return `Evaluation error [${result.error.code}]: ${result.error.message}`;
  }

  return JSON.stringify(result, null, 2);
}
