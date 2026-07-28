import { existsSync, readFileSync } from 'node:fs';
import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

export interface RequiredHeading {
  level: number;
  text: string;
}

export interface RequiredHeadingsParams {
  path: string;
  headings: RequiredHeading[];
}

function extractHeadings(markdown: string): Array<{ level: number; text: string }> {
  const re = /^(#{1,6})\s+(.+)$/gm;
  const headings: Array<{ level: number; text: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(markdown)) !== null) {
    headings.push({ level: match[1].length, text: match[2].trim() });
  }
  return headings;
}

function resolveContent(value: unknown): string | undefined {
  if (typeof value === 'string') {
    if (existsSync(value)) {
      return readFileSync(value, 'utf8');
    }
    return value;
  }
  return undefined;
}

export function createRequiredHeadingsEvaluator(params: RequiredHeadingsParams): GateCheckEvaluator {
  return {
    id: 'required-headings',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const raw = readPath(context, params.path);
      const content = resolveContent(raw);

      const headings = content !== undefined ? extractHeadings(content) : [];

      for (const required of params.headings) {
        const found = headings.some(h => h.level === required.level && h.text === required.text);
        if (!found) {
          const evRaw = readPath(evidence, params.path);
          const evContent = resolveContent(evRaw);
          if (evContent !== undefined) {
            const evHeadings = extractHeadings(evContent);
            const evFound = evHeadings.some(h => h.level === required.level && h.text === required.text);
            if (evFound) continue;
          }
          return 'FAIL';
        }
      }

      return 'PASS';
    },
  };
}
