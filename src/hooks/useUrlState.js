import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

// Like useState, but the value lives in the URL (?key=value). That way a
// page opened from a tab/sub-tab (an order, a customer…) can go "Back" to
// exactly that tab instead of the dashboard's default one. Uses `replace` so
// flipping between tabs doesn't pile up browser-history entries.
export function useUrlState(key, defaultValue, allowed) {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = raw && (!allowed || allowed.includes(raw)) ? raw : defaultValue;

  const setValue = useCallback(
    (next) => {
      setParams(
        (prev) => {
          const n = new URLSearchParams(prev);
          if (next === defaultValue) n.delete(key);
          else n.set(key, next);
          return n;
        },
        { replace: true }
      );
    },
    [key, defaultValue, setParams]
  );

  return [value, setValue];
}
