import { useCallback, useEffect, useState } from 'react';

const REQUEST_TIMEOUT_MS = 12_000;

export function useAtlasData<T>(url: string, enabled = true, parse?: (value: T) => T) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!enabled || data || failed) return;
    let current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<T>;
      })
      .then((value) => {
        if (current) setData(parse ? parse(value) : value);
      })
      .catch(() => {
        if (current) setFailed(true);
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      current = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [url, enabled, attempt, data, failed, parse]);

  return { data, failed, retry };
}
