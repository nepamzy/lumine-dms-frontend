import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { rejectDistributor } from "../../api/admin";
import { useUrlState } from "../../hooks/useUrlState";
import { day } from "../../utils/dates";
import { Badge, Button, EmptyState, Icon, SearchBox, SectionTitle, useToast } from "../../components/ui";
import Loaded from "../../components/dash/Loaded";
import { findIn } from "../../components/dash/OrderBrowser";
import { orderForLink } from "../../components/dash/RegisterCustomer";
import ApproveSheet from "../../components/admin/ApproveSheet";
import ConfirmAction from "../../components/admin/ConfirmAction";
import { AccountNo } from "../../components/admin/PersonParts";
import TeamPerson, { customersOf, repsOf } from "../../components/admin/TeamPerson";
import { personLink, shownName, teamTab } from "../../components/admin/book";

const WORDS = {
  distributor: { title: "Distributors", one: "distributor", intro: "They buy stock at distributor prices and can have sales reps and customers of their own." },
  sales_rep: { title: "Sales reps", one: "sales rep", intro: "They look after customers, place orders for them and collect payments." },
};
const count = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

// Distributors or sales reps. Anyone waiting to be let in comes first.
export default function Team({ type, team, customers, orders }) {
  const toast = useToast();
  const [params] = useSearchParams();
  const [q, setQ] = useUrlState("q", "");
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const person = params.get("person");
  if (person) return <TeamPerson key={person} id={person} team={team} customers={customers} orders={orders} />;

  const w = WORDS[type];
  const tab = teamTab(type);
  const under = (d) => (team.data || []).find((x) => x.id === d.registered_by_distributor_id);

  const looksAfter = (d) => {
    const own = customersOf(customers.data, d.id).length;
    if (type === "sales_rep") return count(own, "customer");
    const reps = repsOf(team.data, d.id);
    const all = own + reps.reduce((s, r) => s + customersOf(customers.data, r.id).length, 0);
    return `${count(all, "customer")}, ${count(reps.length, "sales rep")}`;
  };

  return (
    <section>
      <SectionTitle title={w.title}>{w.intro}</SectionTitle>
      <Loaded from={team} rowClass="h-[84px]">
        {(everyone) => {
          const all = everyone.filter((d) => d.distributor_type === type);
          const waiting = all.filter((d) => d.approval_status === "pending").sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
          const match = (d) => findIn(q, d.full_name, d.business_name, d.email, d.phone, d.state, under(d) && shownName(under(d)));
          const approved = all.filter((d) => d.approval_status === "approved");
          const found = approved.filter(match).sort((a, b) => shownName(a).localeCompare(shownName(b)));
          const out = all.filter((d) => ["rejected", "suspended"].includes(d.approval_status) && match(d));
          return (
            <>
              {waiting.length > 0 && (
                <section aria-labelledby="waiting" className="rounded-card bg-gold-200 p-4 sm:p-5 mb-6">
                  <h3 id="waiting" className="text-lg mb-3">Waiting for your approval</h3>
                  <ul className="flex flex-col gap-2.5">
                    {waiting.map((d) => (
                      <li key={d.id} className="bg-white rounded-ctl p-4 flex flex-col sm:flex-row sm:items-center gap-x-5 gap-y-3">
                        <div className="flex-1 min-w-0">
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Link to={personLink(tab, d.id)} state={{ inside: true }} className="link font-bold break-words">{shownName(d)}</Link>
                            <AccountNo person={d} />
                          </p>
                          <p className="text-[15px] text-navy-900/75">{[shownName(d) !== d.full_name && d.full_name, d.phone, d.state].filter(Boolean).join(", ")}</p>
                          <p className="text-sm text-navy-900/70">Signed up {day(d.created_at)}</p>
                        </div>
                        <div className="flex gap-2.5">
                          <Button variant="navy" icon="check" className="flex-1" aria-label={`Approve ${shownName(d)}`} onClick={() => setApproving(d)}>Approve</Button>
                          <Button variant="outline" className="flex-1 whitespace-nowrap" aria-label={`Turn down ${shownName(d)}`} onClick={() => setRejecting(d)}>Turn down</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {approved.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search a name, phone or state" className="mb-3" />}
              {approved.length === 0 ? (
                <EmptyState icon={type === "distributor" ? "storefront" : "identification-badge"} title={`No ${w.one}s yet`}>Once you approve somebody they show here.</EmptyState>
              ) : found.length === 0 ? (
                <p className="panel p-5 text-[15px]">No {w.one} matches “{q}”.</p>
              ) : (
                <ul className="panel divide-y divide-frost-200">
                  {found.map((d) => (
                    <li key={d.id} className="relative flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link to={personLink(tab, d.id)} state={{ inside: true }} className="font-bold leading-snug break-words after:absolute after:inset-0">{shownName(d)}</Link>
                          <AccountNo person={d} />
                        </p>
                        <p className="text-[15px] text-navy-900/70">{[shownName(d) !== d.full_name && d.full_name, d.phone, d.state].filter(Boolean).join(", ")}</p>
                        <p className="text-sm text-navy-900/70">{customers.data && looksAfter(d)}{under(d) && `, under ${shownName(under(d))}`}</p>
                      </div>
                      {type === "distributor" && <Button size="sm" variant="outline" to={orderForLink(d.user_id, shownName(d), "distributor")} className="relative z-10 !min-h-[44px] max-sm:hidden">Order for them</Button>}
                      <Icon name="caret-right" size={18} className="text-navy-900/40" />
                    </li>
                  ))}
                </ul>
              )}

              {out.length > 0 && (
                <details className="mt-5 group">
                  <summary className="inline-flex items-center gap-2 font-bold text-navy-700 min-h-[44px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <Icon name="caret-right" size={18} className="transition-transform group-open:rotate-90" /> Turned down or suspended ({out.length})
                  </summary>
                  <ul className="panel divide-y divide-frost-200 mt-2">
                    {out.map((d) => (
                      <li key={d.id}>
                        <Link to={personLink(tab, d.id)} state={{ inside: true }} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                          <span className="flex-1 min-w-0">
                            <span className="block font-bold leading-snug break-words">{shownName(d)}</span>
                            <span className="block text-[15px] text-navy-900/70">{[shownName(d) !== d.full_name && d.full_name, d.phone, d.state].filter(Boolean).join(", ")}</span>
                          </span>
                          <Badge tone="danger">{d.approval_status === "rejected" ? "Turned down" : "Suspended"}</Badge>
                          <Icon name="caret-right" size={18} className="text-navy-900/40" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          );
        }}
      </Loaded>

      {approving && <ApproveSheet person={approving} onDone={team.reload} onClose={() => setApproving(null)} />}
      {rejecting && (
        <ConfirmAction
          title={`Turn down ${shownName(rejecting)}?`}
          confirmLabel="Turn down"
          danger
          onConfirm={async () => {
            await rejectDistributor(rejecting.id);
            await team.reload();
            toast(`${shownName(rejecting)} was turned down`);
          }}
          onClose={() => setRejecting(null)}
        >
          They'll get a message saying so, and they won't be able to sign in. You can still approve them later.
        </ConfirmAction>
      )}
    </section>
  );
}
