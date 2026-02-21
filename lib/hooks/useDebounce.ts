import { useEffect, useRef, useState } from "react";

/**
 * Debounces a value. Returns the debounced value after `delay` ms.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/**
 * Returns a stable callback that stays fresh but never causes re-renders.
 */
export function useStableCallback<T extends (...args: any[]) => any>(fn: T): T {
  const ref = useRef(fn);
  ref.current = fn;
  return ((...args: any[]) => ref.current(...args)) as T;
}
