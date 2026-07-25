# GateSystem — Guía de uso

Motor de validación (gate engine) para verificar respuestas, estados o
salidas producidas por agentes opencode.

> **Estado:** El core del engine está completo.  La arquitectura de
> integración final (cómo y cuándo se invoca el validador) aún está en
> definición.  Actualmente el engine expone API programática y funciones
> CLI listas para integrarse.

## Índice

- [Instalación](#instalación)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Main entry point](#main-entry-point)
- [Tests](#tests)
- [API completa](#api-completa)
- [Flujo de uso típico](#flujo-de-uso-típico)
- [CLI](#cli)
- [Arquitectura](#arquitectura)
- [Tipos principales](#tipos-principales)

---

## Instalación

```bash
npm install
npm run build     # compila TypeScript → dist/
npm test          # ejecuta 270 tests
npm run typecheck # verifica tipos
```

## Estructura del proyecto

```
gate-system/
├── src/gate-system/
│   ├── index.ts                  # Entry point — exporta todo
│   ├── canonical-json.ts         # TASK-001: JSON canónico
│   ├── hash.ts                   # TASK-002: SHA-256
│   ├── registry.ts               # TASK-003/TASK-022: DefinitionRegistry
│   ├── check-registry.ts         # TASK-004: CheckRegistry
│   ├── path-reader.ts            # TASK-005/TASK-006/TASK-027: readPath, existsPath
│   ├── decision-aggregator.ts    # TASK-007: aggregateChecks
│   ├── engine-error-handler.ts   # TASK-008: manejo de errores
│   ├── required-path.ts          # TASK-009
│   ├── string-not-empty.ts       # TASK-010
│   ├── boolean-equals.ts         # TASK-011
│   ├── value-in.ts               # TASK-012
│   ├── array-empty.ts            # TASK-013
│   ├── array-not-empty.ts        # TASK-014
│   ├── result-builder.ts         # TASK-015/TASK-016/TASK-017
│   ├── gate-engine.ts            # TASK-018: evaluate()
│   ├── definition-validator.ts   # TASK-019: validateDefinition
│   ├── request-validator.ts      # TASK-020: validateRequest
│   ├── definition-resolver.ts    # TASK-021: getDefinition
│   ├── cli-evaluate.ts           # TASK-023: CLI evaluate
│   ├── cli-validate-definition.ts# TASK-024: CLI validate-definition
│   ├── cli-explain.ts            # TASK-025: CLI explain
│   ├── block-eval.ts             # TASK-026: bloqueo de eval
│   └── input-validator.ts        # TASK-028: validateInputSize
├── tests/                        # 270 tests (vitest)
└── package.json
```

## Main entry point

`src/gate-system/index.ts` es el punto de entrada. Exporta todas las funciones públicas:

```ts
// Funciones principales
import {
  evaluate,
  validateDefinition,
  validateRequest,
  getDefinition,
  listDefinitions,
  buildResult,
  buildSummary,
  suggestTransition,
  blockEvalInDefinition,
  readPath,
  existsPath,
  canonicalStringify,
  sha256Hash,
  aggregateChecks,
  validateInputSize,
  registerDefinition,
  registerEvaluator,
  handleEngineError,
  handleEngineErrorWithCode,

  // Evaluadores (creators)
  createRequiredPathEvaluator,
  createStringNotEmptyEvaluator,
  createBooleanEqualsEvaluator,
  createValueInEvaluator,
  createArrayEmptyEvaluator,
  createArrayNotEmptyEvaluator,

  // CLI
  runCliEvaluate,
  runCliValidateDefinition,
  runCliExplain,
} from './gate-system/index.js';

// Tipos
import type {
  GateEvaluationResult,
  GateResultSummary,
  GateEvaluationRequest,
  EvaluateResult,
  GateCheckResult,
  GateDecision,
  CheckResult,
  GateDefinition,
  GateDefinitionReference,
  GateCheckEvaluator,
  GateEngineError,
  GateErrorResult,
  TransitionMap,
  BuildResultParams,
  CliEvaluateParams,
  CliValidateDefinitionParams,
  CliExplainParams,
} from './gate-system/index.js';
```

## Tests

```bash
npm test              # ejecuta todos los tests (vitest)
npm run test:watch    # modo watch
npm run typecheck     # verificación de tipos (tsc --noEmit)
```

Los tests están en `tests/` con un archivo por módulo. Cubren:

- **270 tests** en 25 archivos
- Casos exitosos, casos de error, valores límite
- Inmutabilidad de objetos de entrada
- Determinismo (mismo input → mismo output)

## API completa

### Gate Engine — `evaluate(input)`

Función principal que orquesta la evaluación completa.

```ts
function evaluate(input: unknown): GateEvaluationResult | GateErrorResult
```

**Parámetros:**
- `input`: objeto con `executionId`, `gateId`, `gateVersion`, `subject`, `currentState`, `context`, `evidence`

**Retorno:**
- `GateEvaluationResult` en éxito con `decision`, `checks`, `summary`, `hashes`
- `GateErrorResult` en error con `error.code` y `error.message`

**Errores:**
- `REQUEST_INVALID` — request mal formado
- `DEFINITION_NOT_FOUND` — definición no encontrada

### Validación de request — `validateRequest(input)`

Valida la estructura de un request de evaluación.

```ts
function validateRequest(input: unknown, maxSize?: number): GateEvaluationRequest
```

**Errores:**
- `REQUEST_INVALID` — campos faltantes, vacíos o inválidos

**Estados permitidos:** `pending`, `running`, `completed`, `failed`, `skipped`

### Validación de definición — `validateDefinition(input)`

Valida la estructura de una definición de gate.

```ts
function validateDefinition(input: unknown, registry?: CheckRegistry): GateDefinition
```

**Errores:**
- `DEFINITION_INVALID` — definición mal formada, faltan campos obligatorios, evaluador no registrado

### Obtener definición — `getDefinition(id, version?)`

Obtiene una definición registrada. `version` es opcional.

```ts
function getDefinition(id: string, version?: string): GateDefinition
```

Sin versión → devuelve la más reciente (comparación semántica).

**Errores:**
- `DEFINITION_NOT_FOUND` — no existe

### Listar definiciones — `listDefinitions()`

```ts
function listDefinitions(): GateDefinitionReference[]
```

Retorna `[{ id, version, description? }, ...]`.

### Construir resultado — `buildResult(params)`

```ts
function buildResult(params: BuildResultParams): GateEvaluationResult
```

Ensambla el resultado con hashes SHA-256 calculados de la definición y el input.

### Sugerir transición — `suggestTransition(decision, transitions)`

```ts
function suggestTransition(decision: GateDecision, transitions: TransitionMap): string | null
```

Mapea una decisión a una acción definida en la gate.

| Decisión | Campo en transitions |
|----------|---------------------|
| `PASS` | `onPass` |
| `FAIL` | `onFail` |
| `BLOCKED` | `onBlocked` |
| `CHANGE_REQUIRED` | `onChangeRequired` |

### Bloquear eval — `blockEvalInDefinition(definition)`

Escanea recursivamente una definición en busca de `eval()`, `Function()`, etc.

```ts
function blockEvalInDefinition(definition: unknown): void
```

**Errores:**
- `DEFINITION_INVALID` — contiene expresiones inseguras

### Path Reader — `readPath(root, path)` / `existsPath(root, path)`

```ts
function readPath(root: unknown, path: string): unknown
function existsPath(root: unknown, path: string): boolean
```

Lee una ruta punteada (`"a.b.c"`) de un objeto. Rutas bloqueadas: `__proto__`, `constructor`, `prototype`.

### Utilidades

```ts
function canonicalStringify(obj: unknown): string           // JSON con claves ordenadas
function sha256Hash(input: string): string                   // Hash SHA-256 hex
function aggregateChecks(results: GateCheckResult[]): GateDecision  // Precedencia: CHANGE_REQUIRED > FAIL > BLOCKED > PASS
function validateInputSize(input: unknown, maxSize?: number): { valid: true } | { valid: false; error: string }
function handleEngineError(code: EngineErrorCode, message: string): GateErrorResult
```

### Evaluadores (creators)

Cada creator recibe `{ path: string }` y opciones adicionales, retorna un `GateCheckEvaluator`.

```ts
createRequiredPathEvaluator(params)    // PASS si ruta existe, FAIL si no
createStringNotEmptyEvaluator(params)  // PASS si string no vacío, FAIL si no
createBooleanEqualsEvaluator(params)   // PASS si booleano coincide con expected
createValueInEvaluator(params)         // PASS si valor está en allowed[]
createArrayEmptyEvaluator(params)      // PASS si array vacío, FAIL si no
createArrayNotEmptyEvaluator(params)   // PASS si array con elementos, FAIL si no
```

### Registro

```ts
function registerDefinition(definition: GateDefinition): void
function registerEvaluator(evaluator: GateCheckEvaluator): void
```

## Flujo de uso típico

### 1. Definir qué validar (la gate)

Creas una definición que describe los checks que debe pasar la respuesta
del agente:

```ts
import { registerEvaluator, registerDefinition } from './gate-system/index.js';
import { createRequiredPathEvaluator } from './gate-system/index.js';
import { createStringNotEmptyEvaluator } from './gate-system/index.js';
import { validateDefinition, blockEvalInDefinition } from './gate-system/index.js';

// Registrar los evaluadores disponibles
registerEvaluator(createRequiredPathEvaluator({ path: 'result.status' }));
registerEvaluator(createStringNotEmptyEvaluator({ path: 'result.message' }));

// Definir el contrato de validación
const definition = {
  id: 'validar-respuesta-agente',
  version: '1.0',
  appliesTo: ['post-agent'],
  checks: [
    { type: 'required-path', path: 'result.status', required: true },
    { type: 'string-not-empty', path: 'result.message', required: true },
  ],
};

blockEvalInDefinition(definition);
validateDefinition(definition);
registerDefinition(definition);
```

### 2. Evaluar la respuesta del agente

Una vez que el agente produce un resultado, lo pasas por el engine:

```ts
import { evaluate } from './gate-system/index.js';

const respuestaDelAgente = {
  executionId: 'exec-001',
  gateId: 'validar-respuesta-agente',
  gateVersion: '1.0',
  subject: { id: 'tarea-001' },
  currentState: 'completed',
  context: {
    result: {
      status: 'ok',
      message: 'Operación completada exitosamente',
    },
  },
  evidence: {},
};

const resultado = evaluate(respuestaDelAgente);

if ('error' in resultado) {
  console.error(`Error [${resultado.error.code}]: ${resultado.error.message}`);
} else {
  console.log(`Decisión: ${resultado.decision}`);
  console.log(`Resumen:`, resultado.summary);
}
```

### 3. Consultar definiciones disponibles

```ts
import { listDefinitions, getDefinition } from './gate-system/index.js';

// Todas las definiciones registradas
const todas = listDefinitions();

// Obtener la más reciente por nombre
const validador = getDefinition('validar-respuesta-agente');

// Versión específica
const v1 = getDefinition('validar-respuesta-agente', '1.0');
```

## CLI

Todas las funciones CLI leen archivos JSON y escriben a stdout. Están diseñadas para envolverse en un binario.

### CLI evaluate

```ts
import { runCliEvaluate } from './gate-system/index.js';

const output = runCliEvaluate({
  definitionPath: './definition.json',
  requestPath: './request.json',
});
console.log(output);
```

**Archivos de ejemplo:**

`definition.json`:
```json
{
  "id": "deploy-gate",
  "version": "1.0",
  "appliesTo": ["deploy"],
  "checks": [{ "type": "required-path", "path": "data" }]
}
```

`request.json`:
```json
{
  "executionId": "exec-001",
  "gateId": "deploy-gate",
  "gateVersion": "1.0",
  "subject": { "id": "pr-42" },
  "currentState": "pending",
  "context": { "data": "ready" },
  "evidence": {}
}
```

### CLI validate-definition

```ts
import { runCliValidateDefinition } from './gate-system/index.js';

console.log(runCliValidateDefinition({ definitionPath: './gate.json' }));
// → "Definition 'deploy-gate' version '1.0' is valid"
```

### CLI explain

```ts
import { runCliExplain } from './gate-system/index.js';

console.log(runCliExplain({ resultPath: './result.json' }));
// → Desglose formateado de checks, decisiones, resumen y hashes
```

## Arquitectura

### Interna del engine

```
Evaluator Creators ──→ CheckRegistry ──→ evaluate() ──→ GateEvaluationResult
                         ↑                  ↑
Definition ──→ DefinitionRegistry ──────────┘
                         │
Request ──→ validateRequest() ──→ evaluate()
                         │
                    validateInputSize()
```

### Flujo interno de `evaluate()`

1. `validateRequest()` — valida la estructura del request
2. `DefinitionRegistry.getDefinition()` — obtiene la definición (gate)
3. Para cada check en la definición:
   - `CheckRegistry.get(type)` — obtiene el evaluador
   - `evaluator.evaluate(context, evidence)` — ejecuta el check
4. `aggregateChecks(results)` — produce la decisión final
5. `buildResult()` — ensambla el resultado con hashes

### Integración (por definir)

El engine está listo para integrarse de varias formas.  Las opciones en
consideración incluyen:

| Opción | Cómo funciona |
|--------|--------------|
| **CLI manual** | Tras ejecutar un agente, se invoca `cli-evaluate` pasándole la definición y la respuesta del agente |
| **Hook automático** | El agente opencode llama al engine al finalizar, usando una gate determinada por el tipo de operación |
| **Archivo de configuración** | Un `.gaterc.json` mapea operaciones a gates, y el validador se ejecuta automáticamente |
| **API directa** | Otro sistema importa `evaluate()` y decide cuándo y con qué gates ejecutar |

La arquitectura exacta se definirá cuando se integre con el sistema que
consumirá el engine.

### Códigos de error

| Código | Significado | Origen |
|--------|-------------|--------|
| `REQUEST_INVALID` | Request mal formado | `validateRequest` |
| `DEFINITION_INVALID` | Definición inválida | `validateDefinition`, `blockEvalInDefinition` |
| `DEFINITION_NOT_FOUND` | Definición no encontrada | `getDefinition`, `evaluate` |
| `EVALUATOR_NOT_REGISTERED` | Evaluador no registrado | `validateDefinition` |

## Tipos principales

```ts
type CheckResult = 'PASS' | 'FAIL' | 'BLOCKED';
type CheckStatus = 'PASS' | 'FAIL' | 'BLOCKED' | 'CHANGE_REQUIRED' | 'ERROR';
type GateDecision = 'CHANGE_REQUIRED' | 'FAIL' | 'BLOCKED' | 'PASS';
type EngineErrorCode = 'DEFINITION_NOT_FOUND' | 'REQUEST_INVALID' | 'EVALUATOR_NOT_REGISTERED';

interface GateCheckEvaluator {
  id: string;
  evaluate: (context: unknown, evidence: unknown) => CheckResult;
}

interface GateCheckResult {
  status: CheckStatus;
  required: boolean;
}

interface GateDefinition {
  id: string;
  version: string;
  checks?: unknown;
  [key: string]: unknown;
}

interface GateDefinitionReference {
  id: string;
  version: string;
  description?: string;
}

interface GateEvaluationRequest {
  executionId: string;
  gateId: string;
  gateVersion: string;
  subject: { id: string; [key: string]: unknown };
  currentState: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  context: unknown;
  evidence: unknown;
}

interface GateEvaluationResult {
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

interface GateResultSummary {
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  changeRequired: number;
  errors: number;
}

interface GateErrorResult {
  executionStatus: 'ERROR';
  decision: null;
  error: GateEngineError;
}

interface GateEngineError {
  code: EngineErrorCode;
  message: string;
}
```
