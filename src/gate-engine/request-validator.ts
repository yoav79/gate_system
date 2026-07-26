import { validateInputSize } from './input-validator.js';

const ALLOWED_STATES = ['pending', 'running', 'completed', 'failed', 'skipped'] as const;
type AllowedState = typeof ALLOWED_STATES[number];

export interface GateEvaluationRequest {
  executionId: string;
  gateId: string;
  gateVersion: string;
  subject: {
    id: string;
    [key: string]: unknown;
  };
  currentState: AllowedState;
  context: unknown;
  evidence: unknown;
}

export class RequestValidationError extends Error {
  code = 'REQUEST_INVALID' as const;
  constructor(message: string) {
    super(message);
    this.name = 'RequestValidationError';
  }
}

export function validateRequest(
  input: unknown,
  maxSize?: number,
): GateEvaluationRequest {
  if (typeof input !== 'object' || input === null) {
    throw new RequestValidationError('Request must be an object');
  }

  const req = input as Record<string, unknown>;

  if (typeof req.executionId !== 'string' || req.executionId === '') {
    throw new RequestValidationError('Request must have a non-empty "executionId" string');
  }

  if (typeof req.gateId !== 'string' || req.gateId === '') {
    throw new RequestValidationError('Request must have a non-empty "gateId" string');
  }

  if (typeof req.gateVersion !== 'string' || req.gateVersion === '') {
    throw new RequestValidationError('Request must have a non-empty "gateVersion" string');
  }

  if (typeof req.subject !== 'object' || req.subject === null) {
    throw new RequestValidationError('Request must have a non-null object "subject"');
  }

  const subject = req.subject as Record<string, unknown>;
  if (typeof subject.id !== 'string' || subject.id === '') {
    throw new RequestValidationError('Request subject must have a non-empty "id" string');
  }

  if (typeof req.currentState !== 'string' || req.currentState === '') {
    throw new RequestValidationError('Request must have a non-empty "currentState" string');
  }

  if (!ALLOWED_STATES.includes(req.currentState as AllowedState)) {
    throw new RequestValidationError(
      `"currentState" must be one of: ${ALLOWED_STATES.join(', ')}`,
    );
  }

  const sizeResult = validateInputSize(input, maxSize);
  if (!sizeResult.valid) {
    throw new RequestValidationError(sizeResult.error);
  }

  return {
    executionId: req.executionId as string,
    gateId: req.gateId as string,
    gateVersion: req.gateVersion as string,
    subject: {
      id: subject.id as string,
    },
    currentState: req.currentState as AllowedState,
    context: req.context,
    evidence: req.evidence,
  };
}
