const DEFAULT_MAX_SIZE = 1024 * 100;

export function validateInputSize(
  input: unknown,
  maxSize = DEFAULT_MAX_SIZE,
): { valid: true } | { valid: false; error: string } {
  const serialized = typeof input === 'string' ? input : JSON.stringify(input);
  const size = new TextEncoder().encode(serialized).length;

  if (size > maxSize) {
    return {
      valid: false,
      error: `Input exceeds maximum size of ${maxSize} bytes (actual: ${size} bytes)`,
    };
  }

  return { valid: true };
}
