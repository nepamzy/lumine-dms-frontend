import { reassignCustomerDistributor } from "../../api/admin";
import { useToast } from "../ui";
import PickerModal from "./PickerModal";
import { hasBank, paidTo, shownName, teamOptions } from "./book";

// Choose who looks after a customer: any approved sales rep or distributor.
export default function RepPicker({ customer, team, customers, onClose }) {
  const toast = useToast();
  const name = shownName(customer);
  return (
    <PickerModal
      title={`Who looks after ${name}?`}
      description="Their next orders go to this person. Orders already placed stay with whoever has them now."
      options={teamOptions(team.data)}
      value={customer.assigned_distributor_id}
      none="Nobody for now"
      noteOf={(o) => {
        const d = paidTo(team.data, o.id);
        if (!d) return null;
        return hasBank(d)
          ? { tone: "info", text: `Payments for their next orders will go straight to ${shownName(d)}, not to Lumine.` }
          : { tone: "warning", text: `They won't be able to pay online for new orders. That money goes to ${shownName(d)}, who hasn't added a bank account yet.` };
      }}
      actionLabel={(o) => (o.id ? `Give them to ${o.name}` : "Leave them with nobody")}
      onSave={async (id, o) => {
        await reassignCustomerDistributor(customer.id, id);
        await customers.reload();
        toast(id ? `${o.name} now looks after ${name}` : `${name} has no sales rep now`);
      }}
      onClose={onClose}
    />
  );
}
