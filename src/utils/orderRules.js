// Business rules the server enforces, repeated here only so people hear about
// them before they press the button. If a rule changes on the server
// (backend src/modules/orders/order.service.js), change it here too.
export const CUSTOMER_FIRST_PAYMENT_PERCENT = 60;
export const SALES_REP_MAX_PACKS = 5;
export const DELIVERY_WORKING_DAYS = 5;
export const EDIT_WINDOW_HOURS = 48;

export function isSalesRep(user) {
  return user?.role === "distributor" && user?.distributor_type === "sales_rep";
}
export function isTrueDistributor(user) {
  return user?.role === "distributor" && user?.distributor_type === "distributor";
}
// Customers cancel their own orders, and admin can cancel any. Sales reps and
// distributors ask Lumine to do it.
export function mayCancel(user) {
  return user?.role === "customer" || user?.role === "admin";
}
export function homeFor(user) {
  if (user?.role === "admin") return "/admin";
  if (user?.role === "distributor") return "/distributor";
  return "/account";
}
