// A sales rep's target: 30 packs in each of their own months, which start on
// the day they were approved. Same dates as the server works out.
export const TARGET_PACKS = 30;

function addMonths(date, months) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1, date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(date.getUTCDate(), lastDay)); // the 31st becomes the 30th in a short month
  return first;
}

export function cycleNow(approvedAt, now = new Date()) {
  if (!approvedAt) return null;
  const start = new Date(approvedAt);
  let n = Math.max(0, (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + now.getUTCMonth() - start.getUTCMonth() - 1);
  while (addMonths(start, n + 1) <= now) n += 1;
  return { start: addMonths(start, n), end: addMonths(start, n + 1) };
}

export const inCycle = (date, cycle) => Boolean(date) && new Date(date) >= new Date(cycle.start) && new Date(date) < new Date(cycle.end);
