// Remembers, for as long as the site stays open, how far down each page was
// and how many rows of a long list were showing, so Back returns people to the
// row they opened instead of the top of the list.
const scrolls = new Map();
const rows = new Map();

export const placeKey = () => window.location.pathname + window.location.search;
export const rememberScroll = () => scrolls.set(placeKey(), window.scrollY);
export const scrollOf = (key) => scrolls.get(key) || 0;

export const rowsShown = (key) => rows.get(key);
export const rememberRows = (key, n) => rows.set(key, n);
