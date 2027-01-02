const entries = new Map<string, { data: Promise<unknown>; expiresAt: number }>();

/**
 * Returns the cached value for `key`, or loads it and keeps it for `ttlMs`. Requests
 * that arrive during a load share it. A failed load is not kept.
 */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const entry = entries.get(key);
  if (entry && entry.expiresAt > Date.now()) return entry.data as Promise<T>;
  const fresh = { data: load(), expiresAt: Infinity };
  entries.set(key, fresh);
  try {
    const data = await fresh.data;
    fresh.expiresAt = Date.now() + ttlMs;
    return data;
  } catch (error) {
    if (entries.get(key) === fresh) entries.delete(key);
    throw error;
  }
}

export function clearCache() {
  entries.clear();
}
