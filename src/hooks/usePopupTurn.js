import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

// The site has several pop-ups (payment reminder, address, location, install).
// They used to open on top of each other. Each one now asks for a turn: the
// most important one waiting is shown, and the next leaves people alone for a
// while before it comes up.
const REST_MS = 60 * 1000;
const waiting = new Map(); // id -> priority, lowest number first
const listeners = new Set();
let current = null;
let restUntil = Date.now() + 1500; // let the page be seen before anything covers it
let timer = null;

function decide() {
  clearTimeout(timer);
  if (current !== null && !waiting.has(current)) {
    current = null;
    restUntil = Date.now() + REST_MS;
  }
  if (current === null && waiting.size > 0) {
    const wait = restUntil - Date.now();
    if (wait > 0) {
      timer = setTimeout(decide, wait);
    } else {
      current = [...waiting].sort((a, b) => a[1] - b[1])[0][0];
    }
  }
  listeners.forEach((fn) => fn(current));
}

// Never interrupt somebody who is paying, ordering or signing in.
const QUIET_PAGES = /^\/(orders\/|checkout|cart|login|register|forgot-password|verify-reset-code|reset-password)/;

export function usePopupTurn(id, priority, wants) {
  const { pathname } = useLocation();
  const asking = Boolean(wants) && !QUIET_PAGES.test(pathname);
  const [showing, setShowing] = useState(current);

  useEffect(() => {
    listeners.add(setShowing);
    return () => listeners.delete(setShowing);
  }, []);

  useEffect(() => {
    if (!asking) return undefined;
    waiting.set(id, priority);
    decide();
    return () => {
      waiting.delete(id);
      decide();
    };
  }, [id, priority, asking]);

  return asking && showing === id;
}

// "Not now" on an optional question means not today either.
export function snoozed(key) {
  try {
    return Number(localStorage.getItem(`lumine_snooze_${key}`) || 0) > Date.now();
  } catch {
    return false;
  }
}
export function snooze(key, days = 1) {
  try {
    localStorage.setItem(`lumine_snooze_${key}`, String(Date.now() + days * 86_400_000));
  } catch {
    // can't be remembered, so it may ask again next visit
  }
}
