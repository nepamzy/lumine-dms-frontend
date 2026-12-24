import { useCallback, useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "../utils/apiError";
import useAutoRefresh from "./useAutoRefresh";

const NEVER = 2_147_483_647; // the longest wait a browser timer allows

// Loads something and says honestly how it went, so a failed connection never
// looks like an empty list.
//   data: null until the first answer    error: message, or null
//   reload(): load again without blanking what's on screen
//   every: refresh by itself this often, in ms
export default function useLoad(fetcher, deps = [], { every = 0 } = {}) {
  const [state, setState] = useState({ data: null, error: null });
  const ticket = useRef(0);
  const latest = useRef(fetcher);
  latest.current = fetcher;

  const reload = useCallback(async () => {
    const mine = ++ticket.current;
    try {
      const data = await latest.current();
      if (mine === ticket.current) setState({ data, error: null });
      return data;
    } catch (err) {
      if (mine === ticket.current) setState((s) => ({ data: s.data, error: apiErrorMessage(err, "Couldn't load this. Please try again.") }));
      return null;
    }
  }, []);

  useEffect(() => {
    setState({ data: null, error: null });
    reload();
    return () => {
      ticket.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useAutoRefresh(() => {
    if (every) reload();
  }, every || NEVER);

  const setData = useCallback((change) => setState((s) => ({ ...s, data: typeof change === "function" ? change(s.data) : change })), []);
  return { ...state, reload, setData };
}
