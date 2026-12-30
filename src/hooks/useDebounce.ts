import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Returns a debounced copy of `value` that only updates after `delayMs`
 * have elapsed since the last change.
 */
export function useDebounce<T>(value: T, delayMs = 350): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}

/**
 * Returns a debounced wrapper around `callback` with `.run`, `.cancel`, and `.flush` helpers.
 * Automatically cancels any pending timer when the component unmounts.
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delayMs = 350
) {
  const callbackRef = useRef<T>(callback);
  const timerRef = useRef<number | null>(null);
  const pendingArgsRef = useRef<Parameters<T> | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingArgsRef.current = null;
  }, []);

  const run = useCallback(
    (...args: Parameters<T>) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      pendingArgsRef.current = args;
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        const latestArgs = pendingArgsRef.current;
        pendingArgsRef.current = null;
        if (latestArgs) {
          callbackRef.current(...latestArgs);
        }
      }, delayMs);
    },
    [delayMs]
  );

  const flush = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
      const latestArgs = pendingArgsRef.current;
      pendingArgsRef.current = null;
      if (latestArgs) {
        callbackRef.current(...latestArgs);
      }
    }
  }, []);

  useEffect(() => cancel, [cancel]);

  return { run, cancel, flush };
}
