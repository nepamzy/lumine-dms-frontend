import { useCallback, useState } from "react";
import { assignDistributor } from "../../api/admin";
import { useUrlState } from "../../hooks/useUrlState";
import { Button, EmptyState, SectionTitle, Segmented, useToast } from "../../components/ui";
import Loaded from "../../components/dash/Loaded";
import OrderBrowser from "../../components/dash/OrderBrowser";
import PickerModal from "../../components/admin/PickerModal";
import { teamOptions } from "../../components/admin/book";

const needsRep = (o) => o.buyerKind === "customer" && !o.distributor_id && o.status !== "cancelled";
const MORE_FILTERS = [{ value: "norep", label: "No sales rep yet", test: needsRep }];

// "Grace Danladi, with Blessing Okon"
export function orderPeople(o, book) {
  const buyer = book.get(o.customer_id);
  const parts = [];
  if (buyer && buyer.name !== buyer.full_name) parts.push(buyer.full_name);
  // The order list calls every trade buyer "distributor", so go by their account.
  if (buyer?.kind === "sales_rep") parts.push("sales rep, own order");
  else if (o.buyerKind !== "customer") parts.push("distributor");
  else if (o.sales_rep_name) parts.push(`with ${o.sales_rep_name}`);
  if (o.registered_under_distributor_name) parts.push(`under ${o.registered_under_distributor_name}`);
  const text = parts.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function Orders({ orders, team, book }) {
  const toast = useToast();
  const [group, setGroup] = useUrlState("of", "normal", ["normal", "distributor"]);
  const [assigning, setAssigning] = useState(null);
  const nameOf = useCallback((o) => book.get(o.customer_id)?.name || o.customer_name, [book]);
  const findMore = useCallback((o) => [book.get(o.customer_id)?.phone, o.registered_under_distributor_name], [book]);

  return (
    <section>
      <SectionTitle title="All orders">Fully paid ones leave this list when the month closes. They stay on each person's page and in Target overview.</SectionTitle>
      <Loaded from={orders} rowClass="h-[96px]" empty={<EmptyState icon="receipt" title="No orders yet">Orders show here as soon as somebody places one.</EmptyState>}>
        {(rows) => {
          const under = rows.filter((o) => o.registered_under_distributor_id);
          const normal = rows.filter((o) => !o.registered_under_distributor_id);
          return (
            <>
              <Segmented
                label="Which orders"
                value={group}
                onChange={setGroup}
                options={[{ value: "normal", label: `Straight to Lumine (${normal.length})` }, { value: "distributor", label: `Under a distributor (${under.length})` }]}
                size="sm"
                className="mb-3 w-full sm:w-auto"
              />
              {group === "distributor" && <p className="mb-3 text-[15px] text-navy-900/75">From customers and sales reps under a distributor. Their payments go straight to that distributor's bank account.</p>}
              {(group === "normal" ? normal : under).length === 0 ? (
                <EmptyState icon="receipt" title="None right now" />
              ) : (
                <OrderBrowser
                  orders={group === "normal" ? normal : under}
                  nameOf={nameOf}
                  underOf={(o) => orderPeople(o, book)}
                  findMore={findMore}
                  extraFilters={MORE_FILTERS}
                  searchLabel="Search a name, phone or order number"
                  actionOf={(o) => needsRep(o) && <Button size="sm" variant="outline" icon="identification-badge" className="!min-h-[44px]" onClick={() => setAssigning(o)}>Choose a sales rep</Button>}
                />
              )}
            </>
          );
        }}
      </Loaded>
      {assigning && (
        <PickerModal
          title="Choose a sales rep"
          description={<>For {nameOf(assigning)}'s order <span className="tnum">{assigning.order_number}</span>.</>}
          options={teamOptions(team.data, "sales_rep")}
          actionLabel={(p) => `Give it to ${p.name}`}
          onSave={async (id, p) => {
            await assignDistributor(assigning.id, id);
            await orders.reload();
            toast(`${p.name} now looks after ${assigning.order_number}`);
          }}
          onClose={() => setAssigning(null)}
        />
      )}
    </section>
  );
}
