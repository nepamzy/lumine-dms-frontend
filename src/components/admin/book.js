// Names, pages and phone numbers for everyone in the lists, looked up by
// account. Orders only carry the buyer's own name; this adds the business.
export const shownName = (p) => (p.business_name || "").trim() || p.full_name;
export const KINDS = { customer: "Customer", sales_rep: "Sales rep", distributor: "Distributor" };
export const teamTab = (type) => (type === "distributor" ? "distributors" : "salesreps");
export const personLink = (tab, id) => `/admin?tab=${tab}&person=${id}`;

export function makeBook(customers, team) {
  const book = new Map();
  (customers || []).forEach((c) => book.set(c.id, { ...c, kind: "customer", name: shownName(c), to: personLink("customers", c.id) }));
  (team || []).forEach((d) => book.set(d.user_id, { ...d, kind: d.distributor_type, name: shownName(d), to: personLink(teamTab(d.distributor_type), d.id) }));
  return book;
}

// Choices for "who looks after them": approved sales reps and distributors.
export function teamOptions(team, only) {
  return (team || [])
    .filter((d) => d.approval_status === "approved" && (!only || d.distributor_type === only))
    .map((d) => ({ id: d.id, name: shownName(d), sub: [shownName(d) !== d.full_name && d.full_name, KINDS[d.distributor_type], d.state].filter(Boolean).join(", ") }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Whose bank account gets the money from new orders of somebody this person
// looks after: a distributor's own, the distributor a sales rep works under,
// or null when it comes to Lumine.
export function paidTo(team, id) {
  const find = (x) => (team || []).find((d) => d.id === x);
  const who = find(id);
  if (!who) return null;
  return who.distributor_type === "distributor" ? who : find(who.registered_by_distributor_id) || null;
}
// Without one, nobody under a distributor can pay online.
export const hasBank = (d) => Boolean(d.paystack_subaccount_code);
