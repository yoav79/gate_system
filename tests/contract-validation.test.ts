import { describe, it, expect } from 'vitest';
import { createContractValidationEvaluator, validateContract, parseContractFile } from '../src/gate-engine/contract-validation.js';

const CONTRACT_PATH = 'contracts/task.contract.md';

const validDoc = `# TASK-001: Crear usuario

## Objective

Build the user registration flow.

## Context

Users need to sign up with email and password.

## Requirements

- Email validation
- Password hashing
- Welcome email

## Acceptance Criteria

- User can register with valid email
- Password is stored hashed
- Welcome email is sent

## Validation

- Verify email format
- Check password strength
- Confirm email delivery`;

describe('parseContractFile', () => {
  it('parses contract structure with title pattern and sections', () => {
    const c = parseContractFile(CONTRACT_PATH);
    expect(c.title.pattern).toContain('TASK');
    expect(c.sections.length).toBe(5);
    expect(c.sections[0].name).toBe('Objective');
    expect(c.sections[0].contentType).toBe('text');
    expect(c.sections[2].contentType).toBe('list');
  });
});

describe('validateContract', () => {
  const contract = parseContractFile(CONTRACT_PATH);

  it('retorna reporte válido para documento que cumple el contrato', () => {
    const r = validateContract(contract, validDoc);
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it('retorna error MISSING_SECTION cuando falta una sección', () => {
    const without = validDoc.replace(/## Acceptance Criteria[\s\S]*?(?=## )/, '');
    const r = validateContract(contract, without);
    expect(r.valid).toBe(false);
    expect(r.errors.some(e => e.code === 'MISSING_SECTION')).toBe(true);
  });

  it('detecta INVALID_FIELD_VALUE en title cuando taskId no cumple patrón', () => {
    const r = validateContract(contract, validDoc.replace('TASK-001', 'X-1'));
    expect(r.valid).toBe(false);
    expect(r.errors.some(e => e.code === 'INVALID_FIELD_VALUE' && e.section === 'title')).toBe(true);
  });

  it('detecta EMPTY_REQUIRED_LIST cuando required:list está vacío', () => {
    const noList = validDoc.replace(/- .+\n?/g, 'parrafo\n');
    const r = validateContract(contract, noList);
    expect(r.errors.some(e => e.code === 'EMPTY_REQUIRED_LIST')).toBe(true);
  });

  it('detecta EXTRA_SECTION cuando hay secciones no definidas', () => {
    const extra = validDoc + '\n## Extra\n\nExtra content';
    const r = validateContract(contract, extra);
    expect(r.errors.some(e => e.code === 'EXTRA_SECTION')).toBe(true);
  });

  it('detecta WRONG_LEVEL cuando el nivel del heading no coincide', () => {
    const badLevel = validDoc.replace(/^## /gm, '### ');
    const r = validateContract(contract, badLevel);
    expect(r.errors.some(e => e.code === 'WRONG_LEVEL')).toBe(true);
  });
});

describe('createContractValidationEvaluator', () => {
  it('PASS para documento válido', () => {
    const ev = createContractValidationEvaluator({ path: 'doc', contractPath: CONTRACT_PATH });
    expect(ev.evaluate({ doc: validDoc }, {})).toBe('PASS');
  });

  it('FAIL para documento inválido', () => {
    const ev = createContractValidationEvaluator({ path: 'doc', contractPath: CONTRACT_PATH });
    expect(ev.evaluate({ doc: '# Bad\n' }, {})).toBe('FAIL');
  });

  it('PASS desde archivo', () => {
    const ev = createContractValidationEvaluator({ path: 'file', contractPath: CONTRACT_PATH });
    expect(ev.evaluate({ file: 'contracts/valid-task.md' }, {})).toBe('PASS');
  });

  it('PASS desde evidence como fallback', () => {
    const ev = createContractValidationEvaluator({ path: 'doc', contractPath: CONTRACT_PATH });
    expect(ev.evaluate({ doc: '' }, { doc: validDoc })).toBe('PASS');
  });

  it('FAIL sin documento', () => {
    const ev = createContractValidationEvaluator({ path: 'doc', contractPath: CONTRACT_PATH });
    expect(ev.evaluate({}, {})).toBe('FAIL');
  });

  it('lanza error si contractPath no existe', () => {
    expect(() => createContractValidationEvaluator({ path: 'doc', contractPath: 'no-existe.md' })).toThrow();
  });
});

describe('contract validation with Metadata fields', () => {
  const metaContractPath = 'contracts/metadata.contract.md';
  const metaDoc = `# EPC-001: Mi épica

## Metadata

- Epic ID: EPC-001
- Status: done

## Objective

Some text.

## Requirements

- Item 1`;

  it('valida campos en Metadata section', () => {
    const c = parseContractFile(metaContractPath);
    const r = validateContract(c, metaDoc);
    expect(r.valid).toBe(true);
  });

  it('detecta field value inválido cuando el valor no cumple patrón', () => {
    const contract = parseContractFile(metaContractPath);
    const doc = `# EPC-001: Mi épica

## Metadata

- Epic ID: INVALID_ID
- Status: done

## Objective

Some text.

## Requirements

- Item 1`;
    const r = validateContract(contract, doc);
    expect(r.valid).toBe(false);
    expect(r.errors.some(e => e.code === 'INVALID_FIELD_VALUE' && e.field === 'Epic ID')).toBe(true);
  });
});
