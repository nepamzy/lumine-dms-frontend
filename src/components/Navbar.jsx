import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useInstallPrompt } from "../utils/installPrompt";
import { usePushNotifications } from "../utils/pushNotifications";
import { homeFor } from "../utils/orderRules";
import { useDarkMode } from "../utils/theme";
import PrivacyEyeButton from "./PrivacyEyeButton";
import InstallSteps from "./InstallSteps";
import Money from "./Money";
import { Logo } from "./ui/Brand";
import { Icon, Button, IconButton, Modal, useToast } from "./ui";

function DeskLink({ to, children, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative h-[72px] inline-flex items-center px-3 text-base font-semibold transition-colors ${
          isActive
            ? "text-navy-900 after:absolute after:left-3 after:right-3 after:bottom-0 after:h-1 after:rounded-t-full after:bg-gold-500"
            : "text-navy-900/75 hover:text-navy-900"
        }`
      }
    >
      {children}
    </NavLink>
  );
}

function PhoneLink({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `py-2.5 text-[15px] whitespace-nowrap font-semibold ${isActive ? "text-navy-700" : "text-navy-900/80"}`}
    >
      {children}
    </NavLink>
  );
}

function BellButton() {
  const push = usePushNotifications();
  const toast = useToast();
  const asked = useRef(false);

  // The hook reports trouble through `error`; say it where the person tapped.
  useEffect(() => {
    if (push.error && asked.current) toast(push.error, { tone: "error" });
  }, [push.error, toast]);

  if (!push.supported) return null;

  if (push.permission === "denied") {
    return (
      <IconButton
        name="bell-slash"
        label="Order alerts are blocked by this browser"
        size={44}
        iconSize={22}
        className="text-status-danger hover:bg-status-danger-soft"
        onClick={() =>
          toast("Alerts are blocked. Open this site's settings in your browser and allow notifications for Lumine.", { tone: "info", duration: 8000 })
        }
      />
    );
  }

  const flip = async () => {
    asked.current = true;
    if (push.subscribed) {
      await push.disable();
      toast("Order alerts are off", { tone: "info" });
    } else {
      await push.enable();
      if (typeof Notification !== "undefined" && Notification.permission === "granted") toast("Order alerts are on");
    }
  };

  return (
    <span className="relative inline-flex">
      <IconButton
        name={push.subscribed ? "bell-fill" : "bell"}
        label={push.subscribed ? "Order alerts are on. Tap to turn them off" : "Get alerts about your orders"}
        aria-pressed={push.subscribed}
        disabled={push.busy}
        onClick={flip}
        size={44}
        iconSize={22}
        className="text-navy-900 hover:bg-frost-100"
      />
      {!push.subscribed && !push.busy && (
        <span aria-hidden="true" className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-gold-500 ring-2 ring-white pointer-events-none" />
      )}
    </span>
  );
}

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { items, total, forCustomer } = useCart();
  const theme = useDarkMode(user, loading);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const toast = useToast();
  const { canInstall, isIOS, promptInstall } = useInstallPrompt();
  const [showInstallSteps, setShowInstallSteps] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const install = async () => {
    if (isIOS) setShowInstallSteps(true);
    else await promptInstall();
  };

  const signOut = async () => {
    setLeaving(true);
    try {
      await logout();
      navigate("/");
    } catch {
      toast("Couldn't sign you out. Check your connection and try again.", { tone: "error" });
    } finally {
      setLeaving(false);
    }
  };

  // While somebody is shopping or paying, the screen belongs to that.
  const busyPage = /^\/(catalog|cart|checkout|orders)/.test(pathname);
  const showCart = user?.role !== "admin" || items.length > 0 || forCustomer;

  return (
    <header className="no-print bg-white border-b border-frost-200 lg:sticky lg:top-0 z-40">
      {/* On an installed iPhone app the status bar sits over the page in white
          text, so give it a navy strip to sit on. */}
      <div aria-hidden="true" className="bg-navy-900" style={{ height: "env(safe-area-inset-top, 0px)" }} />

      <div className="max-w-page mx-auto px-4 sm:px-6 h-[60px] lg:h-[72px] flex items-center gap-2 lg:gap-6">
        <Link to="/" aria-label="Lumine home" className="mr-auto lg:mr-0 rounded-lg">
          <Logo size={42} />
        </Link>

        <nav aria-label="Main" className="hidden lg:flex items-center mr-auto">
          <DeskLink to="/catalog">Shop</DeskLink>
          <DeskLink to="/about">About</DeskLink>
          <DeskLink to="/contact">Contact</DeskLink>
          {user && <DeskLink to={homeFor(user)}>{user.role === "customer" ? "My orders" : "Dashboard"}</DeskLink>}
          {user && <DeskLink to="/profile">Account</DeskLink>}
          {!user && !loading && <DeskLink to="/register">Join Lumine</DeskLink>}
        </nav>

        <div className="flex items-center gap-1 lg:gap-1.5">
          {canInstall && (
            <Button variant="outline" size="sm" icon="device-mobile" onClick={install} className="hidden lg:inline-flex mr-1">
              Install app
            </Button>
          )}
          {user && <BellButton />}
          {user && <PrivacyEyeButton />}
          {theme.allowed && (
            <IconButton
              name={theme.dark ? "sun" : "moon"}
              label={theme.dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={theme.toggle}
              size={44}
              iconSize={22}
              className="text-navy-900 hover:bg-frost-100"
            />
          )}
          {showCart && (
            <Link
              to="/cart"
              className="hidden lg:inline-flex items-center gap-2.5 h-11 pl-3.5 pr-4 rounded-ctl bg-frost-100 hover:bg-frost-200 font-bold text-[15px] transition-colors ml-1"
            >
              <Icon name="shopping-cart-simple" size={21} />
              <span>Cart</span>
              {items.length > 0 && (
                <span className="tnum pl-2.5 border-l border-frost-300">
                  <Money value={Math.round(total)} />
                </span>
              )}
            </Link>
          )}
          {user ? (
            <Button variant="outline" size="sm" onClick={signOut} disabled={leaving} className="hidden lg:inline-flex ml-1 !min-h-[44px]">
              Sign out
            </Button>
          ) : (
            !loading && (
              <Button to="/login" variant="navy" size="sm" className="ml-1 !min-h-[44px] !px-4">
                Sign in
              </Button>
            )
          )}
        </div>
      </div>

      {/* Phones: every link stays in plain sight. The main places are in the
          bar at the bottom of the screen; the rest are here. */}
      <nav aria-label="More" className={`lg:hidden border-t border-frost-200 bg-frost-50 ${busyPage ? "hidden" : ""}`}>
        <div className="max-w-page mx-auto px-4 sm:px-6 flex items-center gap-5 scroll-x">
          <PhoneLink to="/about">About</PhoneLink>
          <PhoneLink to="/contact">Contact</PhoneLink>
          {!user && !loading && <PhoneLink to="/register">Join Lumine</PhoneLink>}
          {canInstall && (
            <button type="button" onClick={install} className="py-2.5 text-[15px] font-semibold text-navy-900/80 whitespace-nowrap">
              Install app
            </button>
          )}
          {user && (
            <button type="button" onClick={signOut} disabled={leaving} className="py-2.5 text-[15px] font-semibold text-navy-900/80 whitespace-nowrap ml-auto disabled:opacity-50">
              Sign out
            </button>
          )}
        </div>
      </nav>

      {showInstallSteps && (
        <Modal
          title="Put Lumine on your phone"
          onClose={() => setShowInstallSteps(false)}
          size="sm"
          footer={<Button full onClick={() => setShowInstallSteps(false)}>Got it</Button>}
        >
          <InstallSteps />
        </Modal>
      )}
    </header>
  );
}
