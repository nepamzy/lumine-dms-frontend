import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useUrlState } from "../../hooks/useUrlState";
import { Badge, Button, EmptyState, Icon, SearchBox, SectionTitle } from "../../components/ui";
import Loaded from "../../components/dash/Loaded";
import { useMore } from "../../components/dash/MoreRows";
import { findIn } from "../../components/dash/OrderBrowser";
import CustomerPerson from "../../components/admin/CustomerPerson";
import { AccountNo } from "../../components/admin/PersonParts";
import RepPicker from "../../components/admin/RepPicker";
import { personLink, shownName } from "../../components/admin/book";

const repOf = (c) => c.assigned_distributor_name || c.assigned_distributor_full_name;

export default function Customers({ team, customers, orders }) {
  const [params] = useSearchParams();
  const person = params.get("person");
  if (person) return <CustomerPerson key={person} id={person} team={team} customers={customers} orders={orders} />;
  return (
    <section>
      <SectionTitle title="Customers">Everyone who buys from Lumine, and who looks after them.</SectionTitle>
      <Loaded from={customers} rowClass="h-[84px]" empty={<EmptyState icon="users" title="No customers yet">Customers show here as soon as they sign up, or a sales rep registers them.</EmptyState>}>
        {(list) => <Book list={list} team={team} customers={customers} />}
      </Loaded>
    </section>
  );
}

function Book({ list, team, customers }) {
  const [q, setQ] = useUrlState("q", "");
  const [who, setWho] = useUrlState("with", "all");
  const [choosing, setChoosing] = useState(null);

  // One line per person who looks after somebody, with how many they have.
  const reps = useMemo(() => {
    const by = new Map();
    list.forEach((c) => {
      if (!c.assigned_distributor_id) return;
      const r = by.get(c.assigned_distributor_id) || { id: c.assigned_distributor_id, name: repOf(c), count: 0 };
      r.count += 1;
      by.set(r.id, r);
    });
    return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [list]);
  const alone = list.filter((c) => !c.assigned_distributor_id).length;

  const found = list.filter(
    (c) =>
      (who === "all" || (who === "nobody" ? !c.assigned_distributor_id : c.assigned_distributor_id === who)) &&
      findIn(q, c.full_name, c.business_name, c.phone, c.email, c.state, c.local_government, c.delivery_address)
  );
  const { visible, more } = useMore(found, 25, `${q}|${who}`);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <SearchBox value={q} onChange={setQ} placeholder="Search a name, phone or place" className="flex-1" />
        <select aria-label="Whose customers to show" value={who} onChange={(e) => setWho(e.target.value)} className="input sm:!w-64 font-semibold">
          <option value="all">Everyone ({list.length})</option>
          {(alone > 0 || who === "nobody") && <option value="nobody">No sales rep ({alone})</option>}
          {reps.map((r) => <option key={r.id} value={r.id}>With {r.name} ({r.count})</option>)}
        </select>
      </div>
      {found.length === 0 ? (
        <EmptyState icon="magnifying-glass" title="No customers match" action={<Button variant="outline" onClick={() => { setQ(""); setWho("all"); }}>Show everyone</Button>} />
      ) : (
        <ul className="panel divide-y divide-frost-200">
          {visible.map((c) => (
            <li key={c.id} className="relative flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link to={personLink("customers", c.id)} state={{ inside: true }} className="font-bold leading-snug break-words after:absolute after:inset-0">{shownName(c)}</Link>
                  <AccountNo person={c} />
                  {c.status !== "active" && <Badge tone="danger">Not active</Badge>}
                </p>
                <p className="text-[15px] text-navy-900/70">{[shownName(c) !== c.full_name && c.full_name, c.phone].filter(Boolean).join(", ")}</p>
                <p className="text-sm text-navy-900/70">{[c.local_government, c.state].filter(Boolean).join(", ")}</p>
                {c.assigned_distributor_id && <p className="sm:hidden text-sm text-navy-900/70">With {repOf(c)}</p>}
              </div>
              {c.assigned_distributor_id ? (
                <span className="max-sm:hidden text-[15px] text-navy-900/75 text-right">with {repOf(c)}</span>
              ) : (
                <Button size="sm" variant="outline" className="relative z-10 !min-h-[44px]" aria-label={`Choose a rep for ${shownName(c)}`} onClick={() => setChoosing(c)}>Choose a rep</Button>
              )}
              <Icon name="caret-right" size={18} className={`text-navy-900/40 ${c.assigned_distributor_id ? "" : "max-sm:hidden"}`} />
            </li>
          ))}
        </ul>
      )}
      {more}
      {choosing && <RepPicker customer={choosing} team={team} customers={customers} onClose={() => setChoosing(null)} />}
    </>
  );
}
