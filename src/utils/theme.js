import { useCallback, useEffect, useState } from "react";

// Dark mode is for these accounts only. Everyone else always sees the light site.
const DARK_ACCOUNTS = ["d373cb1c-37f6-4e59-aa37-d456960c3deb"];

// "on" tells index.html to paint dark straight away, before the app has loaded.
const SHOWING = "lumine_dark";
// What the person picked with the button. Dark until they say otherwise.
const CHOICE = "lumine_dark_choice";

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage is blocked: the choice just isn't remembered
  }
};

export function useDarkMode(user, loading) {
  const allowed = DARK_ACCOUNTS.includes(user?.id);
  const [light, setLight] = useState(() => read(CHOICE) === "light");
  const dark = allowed && !light;

  useEffect(() => {
    if (loading) return; // not yet known who this is: leave the page as it is
    document.documentElement.classList.toggle("dark", dark);
    write(SHOWING, dark ? "on" : null);
  }, [dark, loading]);

  const toggle = useCallback(() => {
    write(CHOICE, light ? null : "light");
    setLight(!light);
  }, [light]);

  return { allowed, dark, toggle };
}
