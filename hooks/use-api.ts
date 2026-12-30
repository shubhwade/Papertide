"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";

type Result<T> = { id: string; data?: T; error?: string };

/**
 * Loads data when the component mounts and again when `key` changes. The previous
 * data stays available while a newer version loads.
 */
export function useApi<T>(key: string, load: () => Promise<T>) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const id = `${key}#${version}`;
  const run = useEffectEvent(load);

  useEffect(() => {
    let current = true;
    run().then(
      (data) => current && setResult({ id, data }),
      (error: unknown) =>
        current && setResult({ id, error: error instanceof Error ? error.message : "Something went wrong" })
    );
    return () => {
      current = false;
    };
  }, [id]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return {
    data: result?.data,
    error: result?.id === id ? result.error : undefined,
    loading: result?.id !== id,
    reload,
  };
}
