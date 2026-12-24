import { useState } from "react";
import { approveDistributor, listTerritories } from "../../api/admin";
import useAction from "../../hooks/useAction";
import useLoad from "../../hooks/useLoad";
import { Button, Field, Modal, Notice, useToast } from "../ui";
import { KINDS, shownName } from "./book";

// Lets somebody in. A territory can be chosen when there's one for their state.
export default function ApproveSheet({ person, onDone, onClose }) {
  const toast = useToast();
  const territories = useLoad(listTerritories);
  const [territory, setTerritory] = useState("");
  const { busy, error, run } = useAction();
  const name = shownName(person);
  const options = (territories.data || []).filter((t) => t.state === person.state);

  const approve = async () => {
    const worked = await run(async () => {
      await approveDistributor(person.id, territory || undefined);
      await onDone();
    }, "Couldn't approve this account. Please try again.");
    if (!worked) return;
    toast(`${name} is approved and can sign in`, { tone: "success" });
    onClose();
  };

  return (
    <Modal
      size="sm"
      title={`Approve ${name}?`}
      description={[name !== person.full_name && person.full_name, KINDS[person.distributor_type], person.state].filter(Boolean).join(", ")}
      dismissible={!busy}
      onClose={onClose}
      footer={
        <div className="flex gap-2.5">
          <Button variant="outline" className="flex-1" disabled={busy} onClick={onClose}>Go back</Button>
          <Button className="flex-1" loading={busy} onClick={approve}>Approve</Button>
        </div>
      }
    >
      <p>They'll get a message, and they can sign in and start working straight away.</p>
      {options.length > 0 && (
        <Field label="Territory" optional className="mt-4">
          {(p) => (
            <select {...p} value={territory} onChange={(e) => setTerritory(e.target.value)} className="input">
              <option value="">None for now</option>
              {options.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
        </Field>
      )}
      {error && <Notice tone="danger" className="mt-4">{error}</Notice>}
    </Modal>
  );
}
