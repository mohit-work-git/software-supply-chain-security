export type Found<T> = {
  found: true;
  record: T;
};

export type Missing = {
  found: false;
};

export type Lookup<T> = Found<T> | Missing;

export function found<T>(record: T): Found<T> {
  return { found: true, record };
}

export const missing: Missing = { found: false };

export function lookupFromNullable<T>(value: T | null): Lookup<T> {
  if (value === null) {
    return missing;
  }

  return found(value);
}
