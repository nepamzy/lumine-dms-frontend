import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getCustomerHistory, removeCustomer, restoreUser } from "../../api/admin";
import { CUSTOMER_TYPES } from "../../data/customerTypes";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { day } from "../../utils/dates";
import { owedOn } from "../../utils/orderStage";
import { Badge, Button, EmptyState, SectionTitle, Segmented, useToast } from "../ui";
import BackLink from "../dash/BackLink";
import Loaded from "../dash/Loaded";
import RemindSheet from "../dash/RemindSheet";
import ConfirmAction from "./ConfirmAction";
import PasswordCode from "./PasswordCode";
import PersonOrders, { OrderFigures } from "./PersonOrders";
import { AccountNo, Details, ManageList, ManageRow, PersonHead } from "./PersonParts";
import RepPicker from "./RepPicker";
import { KINDS, personLink, shownName, teamTab } from "./book";

// One customer: how to reach them, what they've ordered, who looks after them.
export default function CustomerPerson({ id, team, customers, orders }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [view, setView] = useUrlState("view", "orders", ["orders", "account"]);
  const [open, setOpen] = useState(null); // rep | remove | remind
  const history = useLoad(() => getCustomerHistory(id), [id]);
  const person = (customers.data || []).find((c) => c.id === id);

  if (!person) {
    return (
      <div>
        <BackLink to="/admin?tab=customers">Customers</BackLink>
        <Loaded from={customers} rows={2} rowClass="h-40">
          {() => <EmptyState icon="user" title="This customer isn't here any more" action={<Button to="/admin?tab=trash">Look in Trash</Button>}>The account may have been removed.</EmptyState>}
        </Loaded>
      </div>
    );
  }

  const name = shownName(person);
  const find = (rep) => (team.data || []).find((d) => d.id === rep);
  const rep = find(person.assigned_distributor_id);
  const repName = rep ? shownName(rep) : person.assigned_distributor_name || person.assigned_distributor_full_name;
  const inviter = find(person.referred_by_distributor_id);
  const registrar = find(person.registered_by_distributor_id);
  const canSignIn = person.status === "active" && !person.registered_by_distributor_id;
  const list = history.data?.orders || [];
  const owing = list.filter((o) => owedOn(o) > 0);
  const oldest = owing[owing.length - 1];

  return (
    <div>
      <BackLink to="/admin?tab=customers">Customers</BackLink>
      <PersonHead
        person={person}
        name={name}
        kind={CUSTOMER_TYPES.find((t) => t.value === person.customer_type)?.label || KINDS.customer}
        badges={
          <>
            <AccountNo person={person} />
            {person.status !== "active" && <Badge tone="danger">{person.status === "suspended" ? "Suspended" : "Not active"}</Badge>}
            {person.registered_by_distributor_id && <Badge>No sign-in</Badge>}
          </>
        }
        actions={oldest && <Button icon="bell" onClick={() => setOpen("remind")}>Remind them to pay</Button>}
      />

      <div className="panel p-4 sm:px-5 mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex-1 min-w-[12rem]">
          <p className="text-sm text-navy-900/70">Looked after by</p>
          {repName ? (
            <p className="font-bold text-lg leading-snug">
              {rep ? <Link to={personLink(teamTab(rep.distributor_type), rep.id)} state={{ inside: true }} className="link">{repName}</Link> : repName}
              {rep && <span className="font-normal text-[15px] text-navy-900/70"> ({KINDS[rep.distributor_type].toLowerCase()})</span>}
            </p>
          ) : (
            <p className="font-bold text-lg leading-snug text-status-danger">Nobody yet</p>
          )}
        </div>
        <Button variant="outline" onClick={() => setOpen("rep")}>{repName ? "Change" : "Choose a sales rep"}</Button>
      </div>

      {history.data && <OrderFigures orders={list} />}
      <Segmented
        label="What to show"
        options={[{ value: "orders", label: `Orders${history.data ? ` (${list.length})` : ""}` }, { value: "account", label: "Account" }]}
        value={view}
        onChange={setView}
        size="sm"
        className="mb-4"
      />

      {view === "orders" ? (
        <Loaded from={history} rows={3}>{(h) => <PersonOrders orders={h.orders} empty="They haven't ordered yet" />}</Loaded>
      ) : (
        <div className="flex flex-col gap-7">
          <Details
            rows={[
              ["Delivery address", person.delivery_address || person.address, true],
              ["Place", [person.local_government, person.state].filter(Boolean).join(", "), true],
              ["Email", person.email, true],
              ["Joined", day(person.created_at)],
              ["Registered by", registrar && `${shownName(registrar)}, so they have no sign-in of their own`],
              ["Joined through", inviter && `${shownName(inviter)}'s link`],
            ]}
          />
          <section>
            <SectionTitle title="Change this account" />
            <ManageList>
              {canSignIn && <PasswordCode customer={person} name={name} waiting={history.data?.passwordCodeUntil} onMade={history.reload} />}
              <ManageRow title="Remove this account" text="They won't be able to sign in. You can bring the account back from Trash.">
                <Button variant="danger-outline" icon="trash" onClick={() => setOpen("remove")}>Remove</Button>
              </ManageRow>
            </ManageList>
          </section>
        </div>
      )}

      {open === "rep" && <RepPicker customer={person} team={team} customers={customers} onClose={() => setOpen(null)} />}
      {open === "remind" && <RemindSheet customer={person} order={{ id: oldest.id, order_number: oldest.order_number, owed: owedOn(oldest), canSignIn: !person.registered_by_distributor_id }} onClose={() => setOpen(null)} />}
      {open === "remove" && (
        <ConfirmAction
          title={`Remove ${name}?`}
          confirmLabel="Remove account"
          danger
          onConfirm={async () => {
            await removeCustomer(id);
            navigate("/admin?tab=customers", { replace: true });
            await Promise.all([customers.reload(), orders.reload()]);
            toast(`${name} was removed`, {
              action: { label: "Undo", onClick: () => restoreUser(id).then(() => customers.reload()).then(() => toast(`${name} is back`)).catch(() => toast("Couldn't bring them back. Try from Trash.", { tone: "error" })) },
            });
          }}
          onClose={() => setOpen(null)}
        >
          They won't be able to sign in any more, and the account and its history move to Trash. They can sign up again, or you can bring this account back.
        </ConfirmAction>
      )}
    </div>
  );
}
