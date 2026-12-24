import { reassignSalesRep } from "../../api/admin";
import { useToast } from "../ui";
import PickerModal from "./PickerModal";
import { hasBank, shownName, teamOptions } from "./book";

// Change which distributor a sales rep works under, or none. It also decides
// whose bank account their customers' next payments go to, so it says so.
export default function MoveRep({ rep, team, after, onClose }) {
  const toast = useToast();
  const name = shownName(rep);
  return (
    <PickerModal
      title={`Who does ${name} work under?`}
      description="Payments for new orders from their customers go to that distributor's bank account. Orders already placed don't change."
      options={teamOptions(team.data, "distributor").filter((o) => o.id !== rep.id)}
      value={rep.registered_by_distributor_id}
      none="Nobody, directly with Lumine"
      noteOf={(o) => {
        const d = (team.data || []).find((x) => x.id === o.id);
        return d && !hasBank(d) && { tone: "warning", text: `${o.name} hasn't added a bank account yet, so ${name}'s customers won't be able to pay online for new orders.` };
      }}
      actionLabel={(o) => (o.id ? `Move under ${o.name}` : "Work directly with Lumine")}
      onSave={async (to, o) => {
        await reassignSalesRep(rep.id, to);
        await Promise.all([team.reload(), after?.()]);
        toast(to ? `${name} now works under ${o.name}` : `${name} now works directly with Lumine`);
      }}
      onClose={onClose}
    />
  );
}
