import { describe, it, expect } from 'vitest';
import { createRequiredHeadingsEvaluator } from '../src/gate-engine/required-headings.js';

describe('required-headings evaluator', () => {
  const md = `# Resumen

## Alcance
Contenido

## Métricas
- item 1
- item 2

### Sub-detalle
`;

  describe('todos los headings requeridos existen → PASS', () => {
    it('retorna PASS cuando todos los headings requeridos están presentes', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'content',
        headings: [
          { level: 1, text: 'Resumen' },
          { level: 2, text: 'Alcance' },
          { level: 2, text: 'Métricas' },
        ],
      });
      expect(evaluator.evaluate({ content: md }, {})).toBe('PASS');
    });

    it('retorna PASS si hay headings extra además de los requeridos', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'content',
        headings: [{ level: 1, text: 'Resumen' }],
      });
      expect(evaluator.evaluate({ content: md }, {})).toBe('PASS');
    });
  });

  describe('falta un heading requerido → FAIL', () => {
    it('retorna FAIL cuando falta un heading', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'content',
        headings: [
          { level: 1, text: 'Resumen' },
          { level: 2, text: 'Inexistente' },
        ],
      });
      expect(evaluator.evaluate({ content: md }, {})).toBe('FAIL');
    });

    it('retorna FAIL si el nivel no coincide aunque el texto sí', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'content',
        headings: [{ level: 3, text: 'Métricas' }],
      });
      expect(evaluator.evaluate({ content: md }, {})).toBe('FAIL');
    });
  });

  describe('evidencia como fallback', () => {
    it('retorna PASS si el heading está en evidence', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'doc',
        headings: [{ level: 2, text: 'Conclusión' }],
      });
      expect(evaluator.evaluate(
        { doc: '' },
        { doc: '# Otro\n\n## Conclusión\nfin' },
      )).toBe('PASS');
    });
  });

  describe('ruta de archivo', () => {
    it('retorna PASS si el archivo contiene los headings requeridos', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'file',
        headings: [{ level: 1, text: 'GateSystem' }],
      });
      expect(evaluator.evaluate(
        { file: 'README.md' },
        {},
      )).toBe('PASS');
    });
  });

  describe('sin markdown en context ni evidence → FAIL', () => {
    it('retorna FAIL si no hay contenido en ninguna parte', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'content',
        headings: [{ level: 1, text: 'Resumen' }],
      });
      expect(evaluator.evaluate({}, {})).toBe('FAIL');
    });

    it('retorna FAIL si el valor no es string ni ruta válida', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'nums',
        headings: [{ level: 1, text: 'X' }],
      });
      expect(evaluator.evaluate({ nums: 42 }, {})).toBe('FAIL');
    });
  });

  describe('headings sin texto', () => {
    it('ignora líneas con # pero sin texto', () => {
      const evaluator = createRequiredHeadingsEvaluator({
        path: 'content',
        headings: [{ level: 1, text: '' }],
      });
      expect(evaluator.evaluate({ content: '#\n##  \n' }, {})).toBe('FAIL');
    });
  });
});
