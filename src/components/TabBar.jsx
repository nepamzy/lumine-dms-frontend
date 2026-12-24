import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { homeFor } from "../utils/orderRules";
import { Icon } from "./ui";

function tabsFor(user) {
  if (user?.role === "admin") {
    return [
      { to: "/admin", icon: "chart-bar", fill: "chart-bar-fill", label: "Dashboard", tab: null },
      { to: "/admin?tab=orders", icon: "receipt", fill: "receipt-fill", label: "Orders", tab: "orders" },
      { to: "/admin?tab=products", icon: "package", label: "Products", tab: "products" },
      { to: "/catalog", icon: "storefront", fill: "storefront-fill", label: "Shop" },
      { to: "/profile", icon: "user-circle", fill: "user-circle-fill", label: "Account" },
    ];
  }
  const shop = [
    { to: "/", icon: "house", fill: "house-fill", label: "Home", end: true },
    { to: "/catalog", icon: "storefront", fill: "storefront-fill", label: "Shop" },
    { to: "/cart", icon: "shopping-cart-simple", fill: "shopping-cart-simple-fill", label: "Cart", cart: true },
  ];
  if (!user) return [...shop, { to: "/login", icon: "user-circle", fill: "user-circle-fill", label: "Sign in" }];
  return [
    ...shop,
    user.role === "customer"
      ? { to: homeFor(user), icon: "receipt", fill: "receipt-fill", label: "Orders" }
      : { to: homeFor(user), icon: "chart-bar", fill: "chart-bar-fill", label: "Dashboard" },
    { to: "/profile", icon: "user-circle", fill: "user-circle-fill", label: "Account" },
  ];
}

// Phones and small tablets only. The five places people go most, always
// within reach of a thumb.
export default function TabBar() {
  const { user } = useAuth();
  const { items } = useCart();
  const { pathname, search } = useLocation();
  const tab = new URLSearchParams(search).get("tab");
  const tabs = tabsFor(user);

  const isOn = (t) => {
    const path = t.to.split("?")[0];
    if (path === "/admin") {
      if (pathname !== "/admin") return false;
      if (t.tab) return tab === t.tab;
      return tab !== "orders" && tab !== "products";
    }
    if (t.end) return pathname === path;
    if (path === "/cart") return pathname === "/cart" || pathname === "/checkout";
    if (path === "/account") return pathname === "/account" || pathname.startsWith("/orders/");
    return pathname === path;
  };

  return (
    <nav
      aria-label="Quick access"
      className="no-print lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t border-frost-200"
      style={{ padding: "0 env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px)" }}
    >
      <ul className="grid h-16 max-w-xl mx-auto" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0,1fr))` }}>
        {tabs.map((t) => {
          const on = isOn(t);
          return (
            <li key={t.label}>
              <NavLink
                to={t.to}
                end={t.end}
                aria-current={on ? "page" : undefined}
                className={`relative h-full flex flex-col items-center justify-center gap-0.5 ${on ? "text-navy-900" : "text-navy-900/70"}`}
              >
                {on && <span aria-hidden="true" className="absolute top-0 inset-x-[22%] h-[3px] rounded-b-full bg-gold-500" />}
                <span className="relative">
                  <Icon name={on && t.fill ? t.fill : t.icon} size={25} />
                  {t.cart && items.length > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[20px] h-5 px-1 rounded-full bg-gold-500 text-navy-900 text-[12px] font-bold tnum inline-flex items-center justify-center ring-2 ring-white">
                      {items.length}
                    </span>
                  )}
                </span>
                <span className={`text-[13px] leading-none ${on ? "font-bold" : "font-semibold"}`}>{t.label}</span>
                {t.cart && items.length > 0 && <span className="sr-only">, {items.length} {items.length === 1 ? "item" : "items"}</span>}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
