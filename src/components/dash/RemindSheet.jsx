import { useState } from "react";
import { pingCustomer } from "../../api/distributor";
import { useAuth } from "../../context/AuthContext";
import { apiErrorMessage } from "../../utils/apiError";
import { whatsappLink } from "../../utils/contact";
import { naira } from "../../utils/naira";
import { isSalesRep } from "../../utils/orderRules";
import { shareUrl } from "../../utils/site";
import { Button, Field, Modal, Notice, useToast } from "../ui";
import Money from "../Money";

const firstName = (name) => String(name || "").trim().split(/\s+/)[0];

// The ways to ask a customer to finish paying. WhatsApp opens with the message
// typed and the sender presses send; the other button sends Lumine's own
// reminder by email and app notification, which only sales reps can do.
//   customer: {id, full_name, business_name, phone, email}
//   order: {id, order_number, owed, canSignIn}
export default function RemindSheet({ customer, order, onClose }) {
  const toast = useToast();
  const { user } = useAuth();
  const mayPing = isSalesRep(user);
  const lumineReminds = mayPing && Boolean(customer.email);
  const link = `${shareUrl}/orders/${order.id}?pay=1`;
  const me = firstName(user.full_name);
  const [text, setText] = useState(
    `Hello ${firstName(customer.full_name)}, this is ${/^lumine$/i.test(me) ? me : `${me} from Lumine`}. ${naira(order.owed)} is left to pay on your order ${order.order_number}. ` +
      (order.canSignIn ? `You can pay it here: ${link}` : "Please let me know when you're ready to pay it.") +
      " Thank you."
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const chat = whatsappLink(customer.phone, text);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await pingCustomer(customer.id, order.id);
      toast(`Reminder sent to ${customer.business_name || customer.full_name}`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't send the reminder. Please try again."));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`Remind ${customer.business_name || customer.full_name}`}
      description={<><Money value={order.owed} /> is left on order {order.order_number}.</>}
      onClose={onClose}
      footer={
        <div className="grid sm:grid-cols-2 gap-2.5">
          {chat && <Button href={chat} target="_blank" rel="noreferrer" icon="whatsapp-logo" onClick={onClose}>Open WhatsApp</Button>}
          {lumineReminds && <Button variant="outline" icon="envelope-simple" loading={busy} onClick={send}>Send Lumine's reminder</Button>}
          {customer.phone && !(chat && lumineReminds) && <Button variant="outline" icon="phone" href={`tel:${customer.phone}`}>Call {customer.phone}</Button>}
        </div>
      }
    >
      {chat ? (
        <Field label="WhatsApp message" hint="Change it if you like. WhatsApp opens with it typed, and you press send.">
          {(p) => <textarea {...p} rows={7} value={text} onChange={(e) => setText(e.target.value)} className="input" />}
        </Field>
      ) : (
        <Notice tone="warning">{customer.phone ? `${customer.phone} isn't a number WhatsApp can open.` : "There's no phone number saved for this customer."}</Notice>
      )}
      {mayPing && (
        <p className="mt-3 text-[15px] text-navy-900/75">
          {lumineReminds
            ? "Lumine's own reminder goes to their email, and to their phone if they switched notifications on."
            : "This customer has no email saved, so Lumine's own reminder can't reach them. WhatsApp or a call will."}
        </p>
      )}
      {error && <Notice tone="danger" className="mt-3">{error}</Notice>}
    </Modal>
  );
}
