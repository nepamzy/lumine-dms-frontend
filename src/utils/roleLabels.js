// One place that decides what to call people on an order, so a sales rep is
// never labelled "Distributor" (or vice versa) just because both accounts
// share the same underlying role in the database.

// order.buyerKind comes from the backend: "customer" | "salesRepSelf" | "distributor"
export function buyerRoleLabel(buyerKind) {
  if (buyerKind === "salesRepSelf") return "Sales rep";
  if (buyerKind === "distributor") return "Distributor";
  return "Customer";
}

// True when the buyer IS a sales rep / distributor (their own order). Then
// the buyer's name is already shown, so we only tag the role — naming the
// "rep" again would just repeat the same person.
export function isPersonalOrder(order) {
  return order.buyerKind === "salesRepSelf" || order.buyerKind === "distributor";
}

// Label for whoever is assigned to a CUSTOMER's order. assigned_type is the
// assigned account's own type, not a guess from the role.
export function assignedLabel(order) {
  return order.assigned_type === "distributor" ? "Distributor" : "Sales rep";
}
