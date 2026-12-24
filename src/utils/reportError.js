// Error reports go to Sentry. It's a big download, so it comes after the page
// has opened; anything that goes wrong before then is kept and sent once it's in.
let send = null;
const waiting = [];

export function reportError(error, extra) {
  if (!error) return;
  if (send) send(error, extra);
  else if (waiting.length < 20) waiting.push([error, extra]);
}

export function startReporting() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return; // not set up on this copy of the site (local work)

  const onError = (e) => reportError(e.error);
  const onRejection = (e) => reportError(e.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  const load = () =>
    import("./sentry")
      .then((s) => {
        send = s.start({ dsn, environment: import.meta.env.MODE });
        window.removeEventListener("error", onError);
        window.removeEventListener("unhandledrejection", onRejection);
        waiting.splice(0).forEach(([error, extra]) => send(error, extra));
      })
      .catch(() => {}); // offline or blocked: the site works the same without it
  if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 6000 });
  else setTimeout(load, 3000);
}
