import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { changeDistributorType, getDistributorHierarchySalesReps, getDistributorHistory, rejectDistributor, removeDistributor, restoreUser, setDistributorBatch } from "../../api/admin";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { day } from "../../utils/dates";
import { Badge, Button, EmptyState, Icon, Notice, SectionTitle, Segmented, useToast } from "../ui";
import Money from "../Money";
import BackLink from "../dash/BackLink";
import Loaded from "../dash/Loaded";
import { orderForLink } from "../dash/RegisterCustomer";
import ApproveSheet from "./ApproveSheet";
import ConfirmAction from "./ConfirmAction";
import MoveRep from "./MoveRep";
import PersonOrders, { OrderFigures } from "./PersonOrders";
import { AccountNo, Details, ManageList, ManageRow, PersonHead } from "./PersonParts";
import { KINDS, hasBank, personLink, shownName, teamTab } from "./book";

const buyerOf = (o) => o.customer_business_name || o.customer_full_name;
export const customersOf = (customers, id) => (customers || []).filter((c) => c.assigned_distributor_id === id);
export const repsOf = (team, id) => (team || []).filter((d) => d.distributor_type === "sales_rep" && d.registered_by_distributor_id === id);

// One distributor or sales rep: how to reach them, what they've sold, who
// they look after, and everything an admin can change about the account.
export default function TeamPerson({ id, team, customers, orders }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [view, setView] = useUrlState("view", "orders", ["orders", "under", "reps", "customers", "account"]);
  const [open, setOpen] = useState(null); // approve | reject | type | move | remove
  const history = useLoad(() => getDistributorHistory(id), [id]);
  const person = (team.data || []).find((d) => d.id === id);

  if (!person) {
    return (
      <div>
        <BackLink to="/admin?tab=distributors">Distributors</BackLink>
        <Loaded from={team} rows={2} rowClass="h-40">
          {() => <EmptyState icon="user" title="This account isn't here any more" action={<Button to="/admin?tab=trash">Look in Trash</Button>}>It may have been removed.</EmptyState>}
        </Loaded>
      </div>
    );
  }

  const name = shownName(person);
  const isRep = person.distributor_type === "sales_rep";
  const approved = person.approval_status === "approved";
  const parent = (team.data || []).find((d) => d.id === person.registered_by_distributor_id);
  const reps = repsOf(team.data, id);
  const repIds = new Set(reps.map((r) => r.id));
  const theirs = isRep ? customersOf(customers.data, id) : (customers.data || []).filter((c) => c.assigned_distributor_id === id || repIds.has(c.assigned_distributor_id));
  const other = isRep ? "distributor" : "sales_rep";
  const back = `/admin?tab=${teamTab(person.distributor_type)}`;
  const reload = () => Promise.all([team.reload(), history.reload()]);
  const n = (list) => (list ? ` (${list.length})` : "");

  const views = [
    { value: "orders", label: `${isRep ? "Orders" : "Own orders"}${n(history.data?.orders)}` },
    ...(isRep ? [] : [{ value: "under", label: `Orders under them${n(history.data?.repCustomerOrders)}` }, { value: "reps", label: `Sales reps${n(reps)}` }]),
    { value: "customers", label: `Customers${n(customers.data && theirs)}` },
    { value: "account", label: "Account" },
  ];

  return (
    <div>
      <BackLink to={back}>{isRep ? "Sales reps" : "Distributors"}</BackLink>
      <PersonHead
        person={person}
        name={name}
        kind={KINDS[person.distributor_type]}
        badges={<><AccountNo person={person} />{!isRep && person.batch && <Badge>Batch {person.batch}</Badge>}{parent && <Badge icon="storefront">Under {shownName(parent)}</Badge>}</>}
        actions={approved && !isRep && <Button to={orderForLink(person.user_id, name, "distributor")} icon="plus">Order for them</Button>}
      />

      {!approved && (
        <Notice
          tone={person.approval_status === "pending" ? "gold" : "danger"}
          icon={person.approval_status === "pending" ? "hourglass-medium" : "prohibit"}
          title={{ pending: "Waiting for your approval", rejected: "You turned this account down", suspended: "This account is suspended" }[person.approval_status]}
          className="mb-6"
          action={
            <div className="flex flex-wrap gap-2.5">
              <Button size="sm" className="!min-h-[44px]" icon="check" onClick={() => setOpen("approve")}>{person.approval_status === "pending" ? "Approve" : "Approve after all"}</Button>
              {person.approval_status === "pending" && <Button size="sm" variant="outline" className="!min-h-[44px]" onClick={() => setOpen("reject")}>Turn down</Button>}
            </div>
          }
        >
          {person.approval_status === "pending" ? `They signed up on ${day(person.created_at)} and can't sign in until you approve them.` : "They can't sign in."}
        </Notice>
      )}

      {approved && !isRep && !hasBank(person) && theirs.length + reps.length > 0 && (
        <Notice tone="warning" icon="bank" title="No bank account yet" className="mb-6">
          Customers under them can't pay online until they add one. They'll find it under Payout account on their own dashboard.
        </Notice>
      )}

      {history.data && <OrderFigures orders={history.data.orders} paidLabel={isRep ? "Money in" : "Paid"} />}

      <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0 mb-4"><Segmented label="What to show" options={views} value={view} onChange={setView} size="sm" /></div>

      {(view === "orders" || (view === "under" && !isRep)) && (
        <Loaded from={history} rows={3}>
          {(h) =>
            view === "orders" ? (
              <PersonOrders
                orders={h.orders}
                whoOf={isRep ? (o) => (o.customer_full_name === person.full_name ? "Their own order" : buyerOf(o)) : undefined}
                empty={isRep ? "No orders from their customers yet" : "They haven't ordered yet"}
              />
            ) : (
              <>
                <p className="mb-3 text-[15px] text-navy-900/75">From customers and sales reps under them. These payments go straight to their own bank account.</p>
                <PersonOrders orders={h.repCustomerOrders} whoOf={buyerOf} under={(o) => o.placed_by_name && o.placed_by_name !== o.customer_full_name && `Placed by ${o.placed_by_name}`} empty="No orders under them yet" />
              </>
            )
          }
        </Loaded>
      )}
      {view === "reps" && !isRep && <SubReps id={id} />}
      {view === "customers" && (
        <Loaded from={customers} rows={3} rowClass="h-[76px]">
          {() =>
            theirs.length === 0 ? (
              <EmptyState icon="users" title="No customers yet">Customers who join through them show here.</EmptyState>
            ) : (
              <ul className="panel divide-y divide-frost-200">
                {theirs.map((c) => (
                  <li key={c.id}>
                    <Link to={personLink("customers", c.id)} state={{ inside: true }} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold leading-snug break-words">{shownName(c)}</span>
                        <span className="block text-[15px] text-navy-900/70">{[shownName(c) !== c.full_name && c.full_name, c.phone].filter(Boolean).join(", ")}</span>
                        {c.assigned_distributor_id !== id && <span className="block text-sm text-navy-900/70">with {c.assigned_distributor_name || c.assigned_distributor_full_name}</span>}
                      </span>
                      {c.registered_by_distributor_id && <Badge>No sign-in</Badge>}
                      <Icon name="caret-right" size={18} className="text-navy-900/40" />
                    </Link>
                  </li>
                ))}
              </ul>
            )
          }
        </Loaded>
      )}
      {view === "account" && (
        <div className="flex flex-col gap-7">
          <Details
            rows={[
              ["Place", [history.data?.profile?.local_government, person.state].filter(Boolean).join(", "), true],
              ["Address", history.data?.profile?.address, true],
              ["State of origin", [history.data?.profile?.lga_of_origin, history.data?.profile?.state_of_origin].filter(Boolean).join(", "), true],
              ["Town", history.data?.profile?.hometown, true],
              ["Village", history.data?.profile?.village, true],
              ["Nearest landmark", history.data?.profile?.landmark, true],
              ["WhatsApp number", history.data?.profile?.whatsapp, true],
              ["Home address", history.data?.profile?.residential_address, true],
              ["Email", person.email, true],
              ["Referral code", person.referral_code],
              ["Territory", person.territory_name],
              ["Signed up", day(person.created_at)],
              ["Approved", day(person.approved_at)],
              ...(isRep ? [] : [["Agreement signed", history.data?.profile?.agreement_signed_at ? day(history.data.profile.agreement_signed_at) : "Not signed on the website", true]]),
              ["Bank account for payouts", hasBank(person) ? [person.paystack_account_name, person.paystack_account_number].filter(Boolean).join(", ") : !isRep && "None yet. They add it from their own dashboard."],
            ]}
          />
          {history.data?.profile?.agreement_signature && (
            <section>
              <SectionTitle title="Their signature" />
              <img src={history.data.profile.agreement_signature} alt={`Signature of ${person.full_name}`} className="w-full max-w-[300px] rounded-ctl border border-frost-300 bg-[#fff]" />
            </section>
          )}
          <section>
            <SectionTitle title="Change this account" />
            <ManageList>
              {!isRep && (
                <ManageRow title={person.batch ? `Batch ${person.batch}` : "No batch yet"} text="Batch B pays at least 50% before production, and 100% before the order leaves the factory. Batch C is closed.">
                  <Segmented
                    label="Batch"
                    size="sm"
                    value={person.batch || ""}
                    options={["A", "B", "C", "D"].map((b) => ({ value: b, label: b, disabled: b === "C" }))}
                    onChange={async (batch) => {
                      if (batch === person.batch) return;
                      try {
                        await setDistributorBatch(id, batch);
                        await reload();
                        toast(`${name} is now in batch ${batch}`, { tone: "success" });
                      } catch {
                        toast("Couldn't change the batch. Please try again.", { tone: "error" });
                      }
                    }}
                  />
                </ManageRow>
              )}
              {isRep && (
                <ManageRow title={parent ? `Works under ${shownName(parent)}` : "Works directly with Lumine"} text={parent ? "Their customers' payments go to that distributor's bank account." : "Their customers' payments come to Lumine."}>
                  <Button variant="outline" onClick={() => setOpen("move")}>Move</Button>
                </ManageRow>
              )}
              <ManageRow title={`${KINDS[person.distributor_type]} account`} text={isRep ? "A distributor buys stock at distributor prices and can have sales reps." : "A sales rep looks after customers and can't have sales reps."}>
                <Button variant="outline" onClick={() => setOpen("type")}>Change to {KINDS[other].toLowerCase()}</Button>
              </ManageRow>
              <ManageRow title="Remove this account" text="They won't be able to sign in. You can bring the account back from Trash.">
                <Button variant="danger-outline" icon="trash" onClick={() => setOpen("remove")}>Remove</Button>
              </ManageRow>
            </ManageList>
          </section>
        </div>
      )}

      {open === "approve" && <ApproveSheet person={person} onDone={reload} onClose={() => setOpen(null)} />}
      {open === "reject" && (
        <ConfirmAction
          title={`Turn down ${name}?`}
          confirmLabel="Turn down"
          danger
          onConfirm={async () => {
            await rejectDistributor(id);
            await reload();
            toast(`${name} was turned down`);
          }}
          onClose={() => setOpen(null)}
        >
          They'll get a message saying so, and they won't be able to sign in. You can still approve them later.
        </ConfirmAction>
      )}
      {open === "type" && (
        <ConfirmAction
          title={`Make ${name} a ${KINDS[other].toLowerCase()}?`}
          confirmLabel={`Make them a ${KINDS[other].toLowerCase()}`}
          onConfirm={async () => {
            await changeDistributorType(id, other);
            await reload();
            navigate(personLink(teamTab(other), id), { replace: true });
            toast(`${name} is now a ${KINDS[other].toLowerCase()}`, { tone: "success" });
          }}
          onClose={() => setOpen(null)}
        >
          They'll see the {KINDS[other].toLowerCase()} dashboard the next time they sign in. Their orders and customers stay with them.
        </ConfirmAction>
      )}
      {open === "move" && <MoveRep rep={person} team={team} onClose={() => setOpen(null)} />}
      {open === "remove" && (
        <ConfirmAction
          title={`Remove ${name}?`}
          confirmLabel="Remove account"
          danger
          onConfirm={async () => {
            await removeDistributor(id);
            navigate(back, { replace: true });
            await Promise.all([team.reload(), customers.reload(), orders.reload()]);
            toast(`${name} was removed`, {
              action: { label: "Undo", onClick: () => restoreUser(person.user_id).then(() => Promise.all([team.reload(), customers.reload()])).then(() => toast(`${name} is back`, { tone: "success" })).catch(() => toast("Couldn't bring them back. Try from Trash.", { tone: "error" })) },
            });
          }}
          onClose={() => setOpen(null)}
        >
          They won't be able to sign in any more, and the account moves to Trash. They can sign up again, or you can bring this account back.
          {theirs.length > 0 && <strong className="block mt-3">{theirs.length === 1 ? "1 customer is" : `${theirs.length} customers are`} with them. Give {theirs.length === 1 ? "that customer" : "those customers"} to somebody else first, or straight after.</strong>}
        </ConfirmAction>
      )}
    </div>
  );
}

function SubReps({ id }) {
  const reps = useLoad(() => getDistributorHierarchySalesReps(id), [id]);
  return (
    <Loaded from={reps} rows={2} rowClass="h-[76px]" empty={<EmptyState icon="identification-badge" title="No sales reps yet">Sales reps they register show here.</EmptyState>}>
      {(list) => (
        <ul className="panel divide-y divide-frost-200">
          {list.map((r) => (
            <li key={r.id}>
              <Link to={personLink("salesreps", r.id)} state={{ inside: true }} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold leading-snug break-words">{shownName(r)}</span>
                  <span className="block text-[15px] text-navy-900/70">{[shownName(r) !== r.full_name && r.full_name, r.phone].filter(Boolean).join(", ")}</span>
                </span>
                <span className="text-right shrink-0">
                  <span className="price block text-xl leading-tight"><Money whole value={r.total_revenue} /></span>
                  <span className="block text-sm text-navy-900/70">paid in, {Number(r.customer_count)} {Number(r.customer_count) === 1 ? "customer" : "customers"}</span>
                </span>
                <Icon name="caret-right" size={18} className="text-navy-900/40" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Loaded>
  );
}
