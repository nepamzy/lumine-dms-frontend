// Dates written the way people here say them (23 Dec 2026), the same on every
// phone whatever its language setting.
const fmt = (options) => {
  const f = new Intl.DateTimeFormat("en-GB", options);
  return (value) => (value ? f.format(new Date(value)).replace(/\b(am|pm)\b/i, (m) => m.toLowerCase()) : "");
};

export const day = fmt({ day: "numeric", month: "short", year: "numeric" });
export const dayShort = fmt({ day: "numeric", month: "short" });
export const dayTime = fmt({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
export const weekdayTime = fmt({ weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
