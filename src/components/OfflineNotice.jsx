import { useEffect, useState } from "react";
import { Icon } from "./ui";

// Tells people their phone has lost its connection, so they don't think the
// site is broken or that an order went through when it didn't.
export default function OfflineNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (!offline) return null;
  return (
    <div role="status" className="no-print bg-gold-200 text-navy-900 text-[15px] font-semibold">
      <p className="max-w-page mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2.5">
        <Icon name="wifi-slash" size={20} />
        You're offline. You can look around, but orders and payments need a connection.
      </p>
    </div>
  );
}
