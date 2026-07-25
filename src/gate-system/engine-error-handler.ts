export type EngineErrorCode =
  | 'DEFINITION_NOT_FOUND'
  | 'REQUEST_INVALID'
  | 'EVALUATOR_NOT_REGISTERED';

export interface GateEngineError {
  code: EngineErrorCode;
  message: string;
}

export interface GateErrorResult {
  executionStatus: 'ERROR';
  decision: null;
  error: GateEngineError;
}

export function handleEngineError(code: EngineErrorCode, message: string): GateErrorResult {
  return {
    executionStatus: 'ERROR',
    decision: null,
    error: { code, message },
  };
}

const errorMessages: Record<EngineErrorCode, string> = {
  DEFINITION_NOT_FOUND: 'Gate definition not found',
  REQUEST_INVALID: 'Invalid gate evaluation request',
  EVALUATOR_NOT_REGISTERED: 'Evaluator not registered in CheckRegistry',
};

export function handleEngineErrorWithCode(code: EngineErrorCode): GateErrorResult {
  return handleEngineError(code, errorMessages[code]);
}
