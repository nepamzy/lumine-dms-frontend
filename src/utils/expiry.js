import { isSalesRep } from "./orderRules";

// Yoghurt more than two weeks past its date has been sold or thrown away by
// now. It stays on record, but nobody needs warning about it any more.
const NEWS_DAYS = 14;
export const longGone = (row) => row.daysRemaining < -NEWS_DAYS;

// The orders worth a warning, soonest first. Green means more than 40 of its
// 50 days are left, which isn't news either.
export const worthWarning = (rows) =>
  (rows || []).filter((r) => r.band !== "green" && !longGone(r)).sort((a, b) => a.daysRemaining - b.daysRemaining);

// Admin sees every order's date and a sales rep their customers'. For
// everybody else the server sends only what they bought themselves.
export const seesOthers = (user) => user?.role === "admin" || isSalesRep(user);
