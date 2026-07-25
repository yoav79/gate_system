const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);

export function readPath(root: unknown, path: string): unknown {
  if (path === '') {
    return root;
  }

  const segments = path.split('.');
  let current: unknown = root;

  for (const segment of segments) {
    if (current === null || current === undefined) {
      return undefined;
    }

    if (BLOCKED.has(segment)) {
      return undefined;
    }

    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isFinite(index) || index < 0 || index >= current.length) {
        return undefined;
      }
      current = current[index];
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return undefined;
    }
  }

  return current;
}

export function existsPath(root: unknown, path: string): boolean {
  if (path === '') {
    return true;
  }

  const segments = path.split('.');
  let current: unknown = root;

  for (const segment of segments) {
    if (current === null || current === undefined) {
      return false;
    }

    if (BLOCKED.has(segment)) {
      return false;
    }

    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isFinite(index) || index < 0 || index >= current.length) {
        return false;
      }
      current = current[index];
    } else if (typeof current === 'object') {
      if (!Object.hasOwn(current as Record<string, unknown>, segment)) {
        return false;
      }
      current = (current as Record<string, unknown>)[segment];
    } else {
      return false;
    }
  }

  return true;
}
