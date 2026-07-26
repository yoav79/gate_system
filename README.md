# GateSystem

Motor de evaluación (gate engine) para validar respuestas, estados o salidas
producidas por agentes opencode u otros procesos automatizados.

## ¿Qué hace?

Evalúa si un resultado cumple con un conjunto de reglas (checks) definidas
en un contrato (gate).  Produce una decisión: PASS, FAIL, BLOCKED o
CHANGE_REQUIRED, con trazabilidad completa (hashes, resumen, desglose).

## ¿Por qué existe?

Se construyó como pieza central de un sistema de validación post-ejecución
de agentes.  Tras ejecutar un agente opencode, GateSystem permite verificar
que la respuesta cumpla con los requisitos esperados.

## Estado actual

El **core del engine** está completo: API, evaluadores, validación,
CLI, seguridad y 270 tests.  La arquitectura de integración final
(CLI manual, invocación automática desde el agente, pipeline, etc.)
aún está en definición.

## Inicio rápido

```bash
npm install
npm test     # 270 tests
npm run build
```

```ts
import { registerEvaluator, registerDefinition, evaluate } from './gate-engine/index.js';
import { createRequiredPathEvaluator } from './gate-engine/index.js';

registerEvaluator(createRequiredPathEvaluator({ path: 'data' }));

registerDefinition({
  id: 'validador-post-agente',
  version: '1.0',
  appliesTo: ['open-code-agent'],
  checks: [{ type: 'required-path', path: 'data' }],
});

const result = evaluate({
  executionId: 'exec-001',
  gateId: 'validador-post-agente',
  gateVersion: '1.0',
  subject: { id: 'respuesta-001' },
  currentState: 'completed',
  context: { data: 'resultado-del-agente' },
  evidence: {},
});

console.log(result.decision);
```

## Scripts

| Comando | Acción |
|---------|--------|
| `npm run build` | Compila TypeScript |
| `npm test` | 270 tests (vitest) |
| `npm run typecheck` | Verificación de tipos |
| `npm run lint` | Typecheck (alias) |

## Documentación

Ver [`USAGE.md`](./USAGE.md) para API completa, ejemplos, tipos y
arquitectura interna del engine.

## Proyecto base

Generado con DevFlow: planificación con task-planner y ejecución con
next-task-agent sobre 28 tareas distribuidas en 4 waves y 10 épicas.
