import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { placeKey, rememberScroll, scrollOf } from "../utils/placeMemory";

// React Router leaves the page wherever it was scrolled to when you move to
// another page, so new pages used to open half way down. Start each one at the
// top, unless:
//   the link points at a part of the page (like /#faqs): go to that part;
//   somebody pressed Back: put them where they were in the list they left.
export default function ScrollToTop() {
  const { pathname, hash, search } = useLocation();
  const how = useNavigationType();
  // Opening a person inside a dashboard counts as a new page too.
  const page = `${pathname}|${new URLSearchParams(search).get("person") || ""}`;

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    window.addEventListener("scroll", rememberScroll, { passive: true });
    return () => window.removeEventListener("scroll", rememberScroll);
  }, []);

  useEffect(() => {
    const target = !hash && how === "POP" ? scrollOf(placeKey()) : 0;
    if (!hash) window.scrollTo(0, 0);
    if (!hash && !target) return undefined;

    // Lists arrive a moment after the page does, so keep trying until there is
    // enough page to scroll, and stop the moment the person moves it themselves.
    let tries = 0;
    let timer = null;
    const stop = () => {
      clearInterval(timer);
      ["wheel", "touchstart", "keydown"].forEach((e) => window.removeEventListener(e, stop));
    };
    const go = () => {
      tries += 1;
      if (hash) {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (el) el.scrollIntoView();
        if (el || tries > 40) stop();
      } else if (document.documentElement.scrollHeight - window.innerHeight >= target) {
        window.scrollTo(0, target);
        stop();
      } else if (tries > 40) stop();
    };
    ["wheel", "touchstart", "keydown"].forEach((e) => window.addEventListener(e, stop, { passive: true }));
    timer = setInterval(go, 100);
    go();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, hash]);

  return null;
}
