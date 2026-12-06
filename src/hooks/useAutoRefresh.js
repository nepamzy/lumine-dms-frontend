import { useEffect, useRef } from "react";

// Calls `fn` every `ms` while the tab is visible, and once more whenever the
// user comes back to the tab. Keeps dashboards current without a manual reload.
export default function useAutoRefresh(fn, ms = 60000) {
  const saved = useRef(fn);
  useEffect(() => { saved.current = fn; });

  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") saved.current(); };
    const id = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [ms]);
}
