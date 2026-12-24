import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Icon, Modal, SearchBox } from "../ui";
import Money from "../Money";
import PaidBadge from "../dash/PaidBadge";
import { findIn } from "../dash/OrderBrowser";
import { day } from "../../utils/dates";
import { KINDS } from "./book";

// One search for everybody and every open order: a name, a shop, a phone
// number or an order number.
export default function FindAnything({ book, orders, onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const ready = q.trim().length >= 2;
  const people = ready ? [...book.values()].filter((p) => findIn(q, p.name, p.full_name, p.phone, p.email)) : [];
  const found = ready ? (orders || []).filter((o) => findIn(q, o.order_number, o.customer_name, book.get(o.customer_id)?.name)) : [];
  const open = (to) => {
    onClose();
    navigate(to, { state: { inside: true } });
  };
  const row = "w-full flex items-center gap-3 py-3 text-left hover:bg-frost-50 -mx-2 px-2 rounded-ctl";

  return (
    <Modal title="Find" onClose={onClose} size="md" bodyClassName="min-h-[46dvh] sm:min-h-[320px]">
      <SearchBox value={q} onChange={setQ} placeholder="A name, shop, phone or order number" autoFocus />
      {!ready && <p className="mt-4 text-[15px] text-navy-900/70">Type two letters or more. Fully paid orders from past months are on the person's own page.</p>}
      {ready && people.length + found.length === 0 && <p className="mt-4 text-[15px]">Nothing matches “{q.trim()}”.</p>}
      {people.length > 0 && (
        <section className="mt-5">
          <h3 className="text-lg">People</h3>
          <ul className="divide-y divide-frost-200">
            {people.slice(0, 6).map((p) => (
              <li key={`${p.kind}-${p.id}`}>
                <button type="button" onClick={() => open(p.to)} className={row}>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold leading-snug break-words">{p.name}</span>
                    <span className="block text-[15px] text-navy-900/70">{[p.name !== p.full_name && p.full_name, p.phone].filter(Boolean).join(", ")}</span>
                  </span>
                  <Badge>{KINDS[p.kind]}</Badge>
                  <Icon name="caret-right" size={18} className="text-navy-900/40" />
                </button>
              </li>
            ))}
          </ul>
          {people.length > 6 && <p className="text-sm text-navy-900/70 mt-1">{people.length - 6} more. Type a little more to narrow it down.</p>}
        </section>
      )}
      {found.length > 0 && (
        <section className="mt-5">
          <h3 className="text-lg">Orders</h3>
          <ul className="divide-y divide-frost-200">
            {found.slice(0, 8).map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => open(`/orders/${o.id}`)} className={row}>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold leading-snug break-words">{book.get(o.customer_id)?.name || o.customer_name}</span>
                    <span className="block text-[15px] text-navy-900/70 tnum">{o.order_number}, {day(o.created_at)}</span>
                  </span>
                  <span className="text-right">
                    <span className="price block text-lg leading-tight"><Money value={o.total_amount} /></span>
                    {o.status === "cancelled" ? <Badge>Cancelled</Badge> : <PaidBadge percent={o.paymentPercent} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {found.length > 8 && <p className="text-sm text-navy-900/70 mt-1">{found.length - 8} more. Type a little more to narrow it down.</p>}
        </section>
      )}
    </Modal>
  );
}
