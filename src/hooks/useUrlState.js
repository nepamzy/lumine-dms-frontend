import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

// Like useState, but the value lives in the URL (?key=value). That way a
// page opened from a tab/sub-tab (an order, a customer…) can go "Back" to
// exactly that tab instead of the dashboard's default one. Uses `replace` so
// flipping between tabs doesn't pile up browser-history entries.
//   setValue(next, { fresh: true }) also clears everything else in the address
//   (a search, a filter, an open person), for moving to another section.
export function useUrlState(key, defaultValue, allowed) {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = raw && (!allowed || allowed.includes(raw)) ? raw : defaultValue;

  const setValue = useCallback(
    (next, { fresh = false } = {}) => {
      setParams(
        (prev) => {
          const n = new URLSearchParams(fresh ? undefined : prev);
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
