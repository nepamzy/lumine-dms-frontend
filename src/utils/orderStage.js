import { EDIT_WINDOW_HOURS } from "./orderRules";

export const STAGE_NAMES = ["Placed", "In production", "On the way", "Received"];

export const isBatchB = (o) => o.buyerKind === "distributor" && o.buyer_batch === "B";
const percentPaid = (o) => o.payment?.percent ?? o.paymentPercent ?? 0;
// Batch B: nothing is produced until half is paid.
export const awaitingHalf = (o) => isBatchB(o) && percentPaid(o) < 50;

// Where an order has got to, worked out from a row in an order list (rows
// carry the dates but not a ready-made stage). Same rules as the server:
// production starts by itself 48 hours after the order was placed, or earlier
// if an admin marks it.
export function orderStage(o) {
  if (o.status === "cancelled") return { at: -1, key: "cancelled", label: "Cancelled" };
  const everyone = o.received_confirmed_admin_at && o.received_confirmed_buyer_at && (o.received_confirmed_staff_at || o.buyerKind !== "customer");
  if (o.received_confirmed_buyer_at || everyone) return { at: 3, key: "received", label: STAGE_NAMES[3] };
  if (o.transport_confirmed_at) return { at: 2, key: "transport", label: STAGE_NAMES[2] };
  const hours = (Date.now() - new Date(o.created_at).getTime()) / 3_600_000;
  if (!awaitingHalf(o) && (o.production_confirmed_at || hours >= EDIT_WINDOW_HOURS)) return { at: 1, key: "production", label: STAGE_NAMES[1] };
  return { at: 0, key: "placed", label: STAGE_NAMES[0] };
}

export function owedOn(o) {
  if (o.status === "cancelled") return 0;
  return Math.max(0, Math.round((Number(o.total_amount) - Number(o.paid_amount || 0)) * 100) / 100);
}

// Paid enough to go (the server refuses a first payment that is too small, so
// any payment means it was met), past the 48 hours, and not sent yet.
export function waitingToLeave(o) {
  return orderStage(o).key === "production" && Number(o.paid_amount) > 0 && !(isBatchB(o) && owedOn(o) > 0);
}

// How paid an order is, in words. Nothing paid yet stays neutral, so a brand
// new order never looks as if something went wrong with it.
export function paidLabel(percent) {
  const p = Number(percent) || 0;
  if (p >= 100) return { tone: "success", icon: "check", text: "Paid in full" };
  if (p <= 0) return { tone: "neutral", text: "Not paid yet" };
  return { tone: p >= 70 ? "warning" : "danger", text: `${Math.max(1, Math.floor(p))}% paid` };
}

export function ageText(date) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : `${days} days ago`;
}
