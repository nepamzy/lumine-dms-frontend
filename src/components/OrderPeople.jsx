import { buyerRoleLabel, isPersonalOrder, assignedLabel } from "../utils/roleLabels";

// "Buyer role · Sales rep: name" snippet for order rows. For a rep's or
// distributor's own order it shows just the role tag (no repeated name).
export default function OrderPeople({ order }) {
  const personal = isPersonalOrder(order);
  return (
    <>
      <span>{buyerRoleLabel(order.buyerKind)}</span>
      {!personal && (
        <>
          {" · "}
          {assignedLabel(order)}:{" "}
          <span className="font-semibold text-navy-900">{order.sales_rep_name || "Unassigned"}</span>
        </>
      )}
      {order.registered_under_distributor_name && (
        <>
          {" · Under distributor: "}
          <span className="font-semibold text-gold-700">{order.registered_under_distributor_name}</span>
        </>
      )}
    </>
  );
}
