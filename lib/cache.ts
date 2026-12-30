const entries = new Map<string, { data: unknown; expiresAt: number }>();

/** Returns the cached value for `key`, or loads it and keeps it for `ttlMs`. */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const entry = entries.get(key);
  if (entry && entry.expiresAt > Date.now()) return entry.data as T;
  const data = await load();
  entries.set(key, { data, expiresAt: Date.now() + ttlMs });
  return data;
}

export function clearCache() {
  entries.clear();
}
