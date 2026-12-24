import { createContext, useContext, useState, useCallback, useMemo } from "react";
import { naira } from "../utils/naira";

const STORAGE_KEY = "lumine_hide_money";
const PrivacyContext = createContext({ hidden: false, toggle: () => {} });

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

// One switch for the whole app: when "hidden" is on, every money figure that
// goes through <Money> / useMoney() renders as ₦•••• instead of the amount.
// Remembered per device so it survives reloads.
export function PrivacyProvider({ children }) {
  const [hidden, setHidden] = useState(readStored);

  const toggle = useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // storage unavailable — still works for this session
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ hidden, toggle }), [hidden, toggle]);
  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}

export const MASK = "••••••";

// For places that need a plain string (template literals, props like value=).
export function useMoney() {
  const { hidden } = usePrivacy();
  return (n) => (hidden ? `₦${MASK}` : naira(n));
}
