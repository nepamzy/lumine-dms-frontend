import { useState } from "react";
import { Button } from "./ui";

const STORAGE_KEY = "lumine_cookie_consent";

function savedChoice() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// Asked once per phone. "Allow" turns on Google Analytics (the consent setup is
// in index.html); "No thanks" leaves it off. Both buttons weigh the same.
export default function CookieConsentPopup() {
  const [choice, setChoice] = useState(savedChoice);
  if (choice) return null;

  const decide = (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // can't be remembered (private browsing), so it asks again next visit
    }
    if (value === "granted" && window.gtag) window.gtag("consent", "update", { analytics_storage: "granted" });
    setChoice(value);
    window.dispatchEvent(new Event("lumine:cookie-consent-decided"));
  };

  return (
    <div role="region" aria-label="Cookies" className="no-print pinned fixed z-[45] px-3 sm:px-6 pb-3 pointer-events-none" style={{ bottom: "calc(var(--tabbar) + var(--bar))" }}>
      <div className="pointer-events-auto max-w-2xl mx-auto bg-white border border-frost-300 rounded-card shadow-float p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <p className="text-[15px] flex-1">Can we use cookies to see how the site is used? It works the same either way.</p>
        <div className="flex gap-2.5">
          <Button size="sm" variant="outline" className="flex-1 min-w-[108px]" onClick={() => decide("denied")}>No thanks</Button>
          <Button size="sm" variant="outline" className="flex-1 min-w-[108px]" onClick={() => decide("granted")}>Allow</Button>
        </div>
      </div>
    </div>
  );
}
