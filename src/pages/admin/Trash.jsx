import { useState } from "react";
import { listDeletedOrders, listTrash, restoreOrder, restoreUser } from "../../api/admin";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { apiErrorMessage } from "../../utils/apiError";
import { day } from "../../utils/dates";
import { groupOrderItems } from "../../utils/pricing";
import { Badge, Button, EmptyState, Notice, SearchBox, SectionTitle, Segmented, useToast } from "../../components/ui";
import Money from "../../components/Money";
import Loaded from "../../components/dash/Loaded";
import { findIn } from "../../components/dash/OrderBrowser";
import PaidBadge from "../../components/dash/PaidBadge";
import { itemsText } from "../../components/admin/PersonOrders";
import { KINDS } from "../../components/admin/book";

const kindOf = (r) => (r.role === "distributor" ? KINDS[r.distributor_type] : KINDS[r.role] || r.role);
const nameOf = (r) => r.distributor_business_name || r.customer_business_name || r.full_name;

// Accounts and orders that were removed. All of it can come back.
export default function Trash({ reloadAll }) {
  const [tab, setTab] = useUrlState("trash", "users", ["users", "orders"]);
  return (
    <section>
      <SectionTitle title="Trash">Nothing here is destroyed. Bring back any account or order and it returns as it was.</SectionTitle>
      <Segmented label="What to show" options={[{ value: "users", label: "Accounts" }, { value: "orders", label: "Orders" }]} value={tab} onChange={setTab} className="mb-4 w-full sm:w-auto" />
      {tab === "users" ? <People reloadAll={reloadAll} /> : <Orders reloadAll={reloadAll} />}
    </section>
  );
}

// Brings one thing back at a time and keeps the reason on screen if it can't.
function useRestore(load, reloadAll) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const restore = async (id, work, message) => {
    setBusy(id);
    setError(null);
    try {
      await work();
      await Promise.all([load.reload(), reloadAll()]);
    } catch (err) {
      setError({ id, text: apiErrorMessage(err, message) });
    } finally {
      setBusy(null);
    }
  };
  return { busy, error, restore };
}

function People({ reloadAll }) {
  const toast = useToast();
  const load = useLoad(listTrash);
  const { busy, error, restore } = useRestore(load, reloadAll);
  const [q, setQ] = useState("");
  return (
    <Loaded from={load} rowClass="h-[84px]" empty={<EmptyState icon="trash" title="No removed accounts">Accounts you remove wait here in case you need them back.</EmptyState>}>
      {(rows) => {
        const found = rows.filter((r) => findIn(q, r.full_name, nameOf(r), r.phone, r.email));
        return (
          <>
            {rows.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search a name or phone" className="mb-3" />}
            {found.length === 0 && <p className="panel p-5 text-[15px]">Nobody matches “{q}”.</p>}
            {found.length > 0 && (
              <ul className="panel divide-y divide-frost-200">
                {found.map((r) => (
                  <li key={r.id} className="p-4 sm:px-5">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-bold leading-snug break-words">{nameOf(r)}</span><Badge>{kindOf(r)}</Badge></p>
                        <p className="text-[15px] text-navy-900/70">{[nameOf(r) !== r.full_name && r.full_name, r.phone].filter(Boolean).join(", ")}</p>
                        <p className="text-sm text-navy-900/70">Removed {day(r.deleted_at)}</p>
                      </div>
                      <Button variant="outline" icon="arrow-counter-clockwise" loading={busy === r.id} disabled={Boolean(busy)} aria-label={`Bring back ${nameOf(r)}`}
                        onClick={() => restore(r.id, () => restoreUser(r.id).then(() => toast(`${nameOf(r)} is back`)), "Couldn't bring this account back. Please try again.")}>
                        Bring back
                      </Button>
                    </div>
                    {error?.id === r.id && <Notice tone="danger" className="mt-3">{error.text}</Notice>}
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      }}
    </Loaded>
  );
}

function Orders({ reloadAll }) {
  const toast = useToast();
  const load = useLoad(listDeletedOrders);
  const { busy, error, restore } = useRestore(load, reloadAll);
  const [checkStock, setCheckStock] = useState(null);
  const [q, setQ] = useState("");
  return (
    <>
      {checkStock && (
        <Notice tone="warning" role="status" title={`${checkStock} is back. Check the stock before you send it`} className="mb-4">
          Its bottles went back on the shelf when it was deleted, so they may have been sold to somebody else since.
        </Notice>
      )}
      <Loaded from={load} rowClass="h-[110px]" empty={<EmptyState icon="trash" title="No removed orders">Orders you delete wait here in case you need them back.</EmptyState>}>
        {(rows) => {
          const found = rows.filter((o) => findIn(q, o.order_number, o.customer_name));
          return (
            <>
              {rows.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search a name or order number" className="mb-3" />}
              {found.length === 0 && <p className="panel p-5 text-[15px]">No order matches “{q}”.</p>}
              {found.length > 0 && (
                <ul className="panel divide-y divide-frost-200">
                  {found.map((o) => (
                    <li key={o.id} className="p-4 sm:px-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-bold leading-snug break-words">{o.customer_name}</p>
                          <p className="text-[15px] text-navy-900/70 tnum">{o.order_number}, <span className="whitespace-nowrap">placed {day(o.created_at)}</span></p>
                          <p className="text-sm text-navy-900/70">Removed {day(o.deleted_at)}</p>
                        </div>
                        <div className="shrink-0 flex flex-col items-end gap-1">
                          <p className="price text-xl leading-tight"><Money value={o.total_amount} /></p>
                          <PaidBadge percent={o.payment?.percent} />
                          {o.status === "cancelled" && <Badge>Cancelled</Badge>}
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[15px] text-navy-900/75 flex-1 min-w-[12rem]">{itemsText(groupOrderItems(o.items).map((i) => ({ productName: i.product_name, size: i.variant_size, quantity: i.quantity })))}</p>
                        <Button variant="outline" icon="arrow-counter-clockwise" loading={busy === o.id} disabled={Boolean(busy)} aria-label={`Bring back order ${o.order_number}`}
                          onClick={() =>
                            restore(
                              o.id,
                              async () => {
                                const result = await restoreOrder(o.id);
                                if (result.data?.stockWasReleased) setCheckStock(o.order_number);
                                toast(`${o.order_number} is back in Orders`);
                              },
                              "Couldn't bring this order back. Please try again."
                            )
                          }>
                          Bring back
                        </Button>
                      </div>
                      {error?.id === o.id && <Notice tone="danger" className="mt-3">{error.text}</Notice>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Loaded>
    </>
  );
}
