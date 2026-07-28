import { existsSync, readFileSync } from 'node:fs';
import { readPath } from './path-reader.js';
import type { GateCheckEvaluator, CheckResult } from './check-registry.js';

// ============================================================
// Types
// ============================================================

export interface ContractValidationParams {
  path: string;
  contractPath: string;
}

export interface FieldSpec {
  name: string;
  required: boolean;
  pattern: string;
}

export interface ContractSection {
  name: string;
  required: boolean;
  order: number;
  level: number;
  isTemplate: boolean;
  headingPattern: string;
  fields?: FieldSpec[];
  contentType?: 'text' | 'list' | 'table' | 'json';
  minItems?: number;
}

export interface ContractStructure {
  title: { pattern: string };
  sections: ContractSection[];
}

export interface ValidationError {
  code: 'MISSING_SECTION' | 'EXTRA_SECTION' | 'WRONG_LEVEL' | 'EMPTY_REQUIRED' | 'INVALID_FIELD_VALUE' | 'EMPTY_REQUIRED_LIST' | 'EMPTY_REQUIRED_TABLE' | 'EMPTY_REQUIRED_JSON';
  section?: string;
  field?: string;
  message: string;
  expected?: string;
  actual?: string;
}

export interface ContractValidationReport {
  valid: boolean;
  contract: string;
  document: string;
  errors: ValidationError[];
  warnings: ValidationError[];
}

// ============================================================
// Constants
// ============================================================

const PATTERNS: Record<string, string> = {
  taskId: 'TASK-\\d{3}',
  epicId: 'EPC-\\d{3}',
};

const VALUE_TYPE_MARKERS = ['text', 'list', 'table', 'json'] as const;

const MARKER_RE = /\{\{(\w+(?::\w+)?)\}\}/g;

// ============================================================
// Helpers
// ============================================================

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getPattern(name: string): string {
  return PATTERNS[name] ?? '.+';
}

function resolveContent(value: unknown): string | undefined {
  if (typeof value === 'string') {
    if (existsSync(value)) return readFileSync(value, 'utf8');
    return value;
  }
  return undefined;
}

function extractSections(body: string): Array<{ level: number; text: string; content: string }> {
  const lines = body.split('\n');
  const sections: Array<{ level: number; text: string; content: string }> = [];
  let cur: { level: number; text: string; start: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+(.+)$/);
    if (m) {
      if (cur) sections.push({ level: cur.level, text: cur.text, content: lines.slice(cur.start, i).join('\n').trim() });
      cur = { level: m[1].length, text: m[2].trim(), start: i + 1 };
    }
  }
  if (cur) sections.push({ level: cur.level, text: cur.text, content: lines.slice(cur.start).join('\n').trim() });
  return sections;
}

// ============================================================
// Contract parsing
// ============================================================

function buildHeadingPatternString(template: string): { pattern: string; markers: string[] } {
  const markers: string[] = [];
  const pattern = template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    markers.push(name);
    return `(${getPattern(name)})`;
  });
  return { pattern: `^${pattern}$`, markers };
}

function parseFieldItem(line: string): { name: string; marker: string } | null {
  const m = line.match(/^-\s+(.+?):\s*\{\{(\w+)\}\}\s*$/);
  if (!m) return null;
  return { name: m[1].trim(), marker: m[2] };
}

function parseContract(content: string): ContractStructure {
  const raw = extractSections(content);
  if (raw.length === 0) return { title: { pattern: '^.+$' }, sections: [] };

  const titlePattern = buildHeadingPatternString(raw[0].text);
  const sections: ContractSection[] = [];
  let order = 0;

  for (const rawSec of raw.slice(1)) {
    order++;
    const hasTemplate = /\{\{/.test(rawSec.text);
    const headingP = hasTemplate ? buildHeadingPatternString(rawSec.text).pattern : `^${escapeRegex(rawSec.text)}$`;

    const fieldLines: Array<{ name: string; marker: string }> = [];
    const contentMarkers: string[] = [];

    for (const line of rawSec.content.split('\n')) {
      const field = parseFieldItem(line);
      if (field) { fieldLines.push(field); }
    }

    let mm: RegExpExecArray | null;
    MARKER_RE.lastIndex = 0;
    while ((mm = MARKER_RE.exec(rawSec.content)) !== null) {
      const full = mm[1];
      if (full.includes(':')) contentMarkers.push(full);
    }

    const section: ContractSection = {
      name: rawSec.text,
      required: true,
      order,
      level: rawSec.level,
      isTemplate: hasTemplate,
      headingPattern: headingP,
      contentType: 'text',
      minItems: 1,
    };

    if (fieldLines.length > 0) {
      section.fields = fieldLines.map(f => ({
        name: f.name,
        required: true,
        pattern: getPattern(f.marker),
      }));
      delete section.contentType;
      delete section.minItems;
    } else {
      for (const cm of contentMarkers) {
        const [prefix, suffix] = cm.split(':');
        if ((prefix === 'required' || prefix === 'optional') && VALUE_TYPE_MARKERS.includes(suffix as any)) {
          section.contentType = suffix as 'text' | 'list' | 'table' | 'json';
          section.minItems = prefix === 'required' ? 1 : 0;
          if (prefix === 'optional') section.required = false;
        }
      }
    }

    sections.push(section);
  }

  return { title: { pattern: titlePattern.pattern }, sections };
}

// ============================================================
// Document analysis
// ============================================================

function checkListItems(content: string): boolean {
  return /^[*-]\s/m.test(content);
}

function checkTable(content: string): boolean {
  return /^\|.+\|$/m.test(content) && /\|[-:]+\|/.test(content);
}

function checkJsonBlock(content: string): boolean {
  return /```json\s*\n[\s\S]*?\n```/.test(content);
}

function extractFieldValues(content: string): Array<{ name: string; value: string }> {
  const fields: Array<{ name: string; value: string }> = [];
  const re = /^-\s+(.+?):\s*(.+)$/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    fields.push({ name: m[1].trim(), value: m[2].trim() });
  }
  return fields;
}

function matchHeading(text: string, section: ContractSection): boolean {
  if (!section.isTemplate) return text === section.name;
  return new RegExp(section.headingPattern).test(text);
}

function validateSectionContent(content: string, section: ContractSection, errors: ValidationError[]): void {
  if (section.fields) {
    const docFields = extractFieldValues(content);
    for (const field of section.fields) {
      if (!field.required) continue;
      const docField = docFields.find(f => f.name === field.name);
      if (!docField) {
        errors.push({
          code: 'INVALID_FIELD_VALUE',
          section: section.name,
          field: field.name,
          message: `Falta el campo obligatorio "${field.name}" en la sección "${section.name}".`,
          expected: field.pattern,
          actual: '(ausente)',
        });
        continue;
      }
      if (field.pattern) {
        const re = new RegExp(`^${field.pattern}$`);
        if (!re.test(docField.value)) {
          errors.push({
            code: 'INVALID_FIELD_VALUE',
            section: section.name,
            field: field.name,
            message: `El valor "${docField.value}" del campo "${field.name}" no cumple el patrón esperado.`,
            expected: field.pattern,
            actual: docField.value,
          });
        }
      }
    }
    return;
  }

  if (!section.required && !content) return;

  switch (section.contentType) {
    case 'text':
      if (!content || content.trim().length === 0) {
        errors.push({
          code: 'EMPTY_REQUIRED',
          section: section.name,
          message: `La sección "${section.name}" debe contener texto no vacío.`,
        });
      }
      break;
    case 'list':
      if (!checkListItems(content)) {
        errors.push({
          code: 'EMPTY_REQUIRED_LIST',
          section: section.name,
          message: `La sección "${section.name}" debe contener al menos un elemento de lista.`,
        });
      }
      break;
    case 'table':
      if (!checkTable(content)) {
        errors.push({
          code: 'EMPTY_REQUIRED_TABLE',
          section: section.name,
          message: `La sección "${section.name}" debe contener una tabla Markdown válida.`,
        });
      }
      break;
    case 'json':
      if (!checkJsonBlock(content)) {
        errors.push({
          code: 'EMPTY_REQUIRED_JSON',
          section: section.name,
          message: `La sección "${section.name}" debe contener un bloque JSON válido.`,
        });
      }
      break;
  }
}

// ============================================================
// Public API
// ============================================================

export function parseContractFile(contractPath: string): ContractStructure {
  if (!existsSync(contractPath)) throw new Error(`Contract file not found: ${contractPath}`);
  return parseContract(readFileSync(contractPath, 'utf8'));
}

export function validateContract(
  contract: ContractStructure,
  docContent: string,
  docId?: string,
  contractId?: string,
): ContractValidationReport {
  const errors: ValidationError[] = [];
  const docSections = extractSections(docContent);

  if (docSections.length > 0) {
    const titleRe = new RegExp(contract.title.pattern);
    if (!titleRe.test(docSections[0].text)) {
      errors.push({
        code: 'INVALID_FIELD_VALUE',
        section: 'title',
        field: 'title',
        message: `El título "${docSections[0].text}" no cumple el patrón del contrato.`,
        expected: contract.title.pattern,
        actual: docSections[0].text,
      });
    }
  }

  let docIdx = 1;
  let extraSectionWarned = false;

  for (const cs of contract.sections) {
    if (docIdx >= docSections.length) {
      if (cs.required) {
        errors.push({
          code: 'MISSING_SECTION',
          section: cs.name,
          message: `Falta la sección obligatoria "${cs.name}".`,
        });
      }
      continue;
    }

    const ds = docSections[docIdx];

    if (!matchHeading(ds.text, cs)) {
      if (cs.required) {
        errors.push({
          code: 'MISSING_SECTION',
          section: cs.name,
          message: `Falta la sección obligatoria "${cs.name}".`,
        });
        continue;
      }
      continue;
    }

    if (ds.level !== cs.level) {
      errors.push({
        code: 'WRONG_LEVEL',
        section: cs.name,
        message: `La sección "${cs.name}" tiene nivel incorrecto (se esperaba h${cs.level}, se encontró h${ds.level}).`,
        expected: `h${cs.level}`,
        actual: `h${ds.level}`,
      });
    }

    validateSectionContent(ds.content, cs, errors);
    docIdx++;
  }

  while (docIdx < docSections.length) {
    if (!extraSectionWarned) {
      errors.push({
        code: 'EXTRA_SECTION',
        section: docSections[docIdx].text,
        message: `Sección extra "${docSections[docIdx].text}" no definida en el contrato.`,
      });
      extraSectionWarned = true;
    }
    docIdx++;
  }

  return {
    valid: errors.length === 0,
    contract: contractId ?? '',
    document: docId ?? '',
    errors,
    warnings: [],
  };
}

export function createContractValidationEvaluator(params: ContractValidationParams): GateCheckEvaluator {
  const contract = parseContractFile(params.contractPath);

  return {
    id: 'contract-validation',
    evaluate: (context: unknown, evidence: unknown): CheckResult => {
      const docContent = resolveContent(readPath(context, params.path));
      if (docContent === undefined || docContent.trim() === '') {
        const evContent = resolveContent(readPath(evidence, params.path));
        if (evContent === undefined || evContent.trim() === '') return 'FAIL';
        return validateContract(contract, evContent, params.path, params.contractPath).valid ? 'PASS' : 'FAIL';
      }
      return validateContract(contract, docContent, params.path, params.contractPath).valid ? 'PASS' : 'FAIL';
    },
  };
}
