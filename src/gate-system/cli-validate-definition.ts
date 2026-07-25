import { readFileSync } from 'node:fs';
import { validateDefinition } from './definition-validator.js';

export interface CliValidateDefinitionParams {
  definitionPath: string;
}

export function runCliValidateDefinition(params: CliValidateDefinitionParams): string {
  let definition: unknown;

  try {
    const content = readFileSync(params.definitionPath, 'utf8');
    definition = JSON.parse(content);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return `Error reading definition file: ${msg}`;
  }

  try {
    const result = validateDefinition(definition);
    return `Definition '${result.id}' version '${result.version}' is valid`;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return `Definition invalid: ${msg}`;
  }
}
