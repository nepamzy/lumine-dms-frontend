import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useInstallPrompt } from "../utils/installPrompt";
import PrivacyEyeButton from "./PrivacyEyeButton";
import { usePushNotifications } from "../utils/pushNotifications";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { items } = useCart();
  const navigate = useNavigate();
  const { canInstall, isIOS, promptInstall } = useInstallPrompt();
  const push = usePushNotifications();

  const handleInstallClick = async () => {
    if (isIOS) {
      window.alert('To install: tap the Share button in Safari, then "Add to Home Screen".');
      return;
    }
    await promptInstall();
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const dashboardPath =
    user?.role === "admin" ? "/admin" : user?.role === "distributor" ? "/distributor" : "/account";

  return (
    <nav className="bg-navy-800 text-cream-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-y-2">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo.png" alt="Lumine" className="w-10 h-10 object-contain" />
          <span className="font-display font-bold tracking-wide text-sm">LUMINE</span>
        </Link>

        <div className="flex items-center gap-3">
          {canInstall && (
            <button
              onClick={handleInstallClick}
              className="text-xs font-bold border border-gold-500 text-gold-500 px-3 py-2 rounded-md hover:bg-gold-500 hover:text-navy-900 transition-colors whitespace-nowrap"
            >
              Install
            </button>
          )}
          {user && push.supported && push.permission === "denied" && (
            // Permission was revoked at the browser/OS level (e.g. a
            // notification long-press "stop" on Android) — previously this
            // button just vanished with no explanation, so someone who'd
            // enabled it before had no way to know it had silently stopped
            // working. Surface it instead of hiding it.
            <span
              title="Notifications are blocked by your browser. Re-enable them in your browser's site settings for Lumine."
              className="text-xs font-bold px-3 py-2 rounded-md border border-red-400/40 text-red-300 whitespace-nowrap cursor-help"
            >
              🔕 Blocked
            </span>
          )}
          {user && <PrivacyEyeButton />}
          {user && push.supported && push.permission !== "denied" && (
            <button
              onClick={push.subscribed ? push.disable : push.enable}
              disabled={push.busy}
              title={push.subscribed ? "Notifications are on — tap to turn off" : "Get notified about your orders"}
              className={`text-xs font-bold px-3 py-2 rounded-md transition-colors whitespace-nowrap disabled:opacity-50 ${
                push.subscribed
                  ? "border border-cream-50/30 text-cream-50/80 hover:bg-cream-50/10"
                  : "border border-gold-500 text-gold-500 hover:bg-gold-500 hover:text-navy-900"
              }`}
            >
              {push.busy ? "…" : push.subscribed ? "🔔 On" : "🔔 Enable"}
            </button>
          )}
          {(user?.role === "customer" || user?.role === "distributor") && (
            <Link to="/cart" className="relative text-sm">
              Cart
              {items.length > 0 && (
                <span className="absolute -top-2 -right-3 bg-gold-500 text-navy-900 text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {items.length}
                </span>
              )}
            </Link>
          )}
          {user ? (
            <button
              onClick={handleLogout}
              className="bg-gold-500 text-navy-900 text-xs font-bold px-3 py-2 rounded-md hover:bg-gold-700 transition-colors whitespace-nowrap"
            >
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="bg-gold-500 text-navy-900 text-xs font-bold px-3 py-2 rounded-md hover:bg-gold-700 transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Links — always visible on every screen size, no hamburger/hidden menu */}
        <div className="w-full flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-cream-50/80 pt-1 border-t border-cream-50/10 mt-1">
          <Link to="/about" className="hover:text-gold-500 transition-colors py-1">
            About
          </Link>
          <Link to="/catalog" className="hover:text-gold-500 transition-colors py-1">
            Catalog
          </Link>
          <Link to="/contact" className="hover:text-gold-500 transition-colors py-1">
            Contact
          </Link>
          {user && (
            <Link to={dashboardPath} className="hover:text-gold-500 transition-colors py-1">
              {user.role === "customer" ? "My Orders" : "Dashboard"}
            </Link>
          )}
          {user && (
            <Link to="/profile" className="hover:text-gold-500 transition-colors py-1">
              Profile
            </Link>
          )}
          {!user && (
            <Link to="/register" className="hover:text-gold-500 transition-colors py-1">
              Join Lumine
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
