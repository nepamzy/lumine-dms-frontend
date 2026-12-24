import { useState } from "react";
import { makePasswordCode } from "../../api/admin";
import { useAuth } from "../../context/AuthContext";
import { apiErrorMessage } from "../../utils/apiError";
import { canEmail, hello, whatsappLink } from "../../utils/contact";
import { weekdayTime } from "../../utils/dates";
import { localPhone } from "../../utils/phone";
import { shareUrl } from "../../utils/site";
import { Button, Field, Modal, Notice, useToast } from "../ui";
import { ManageRow } from "./PersonParts";

// A way back in for a customer who forgot their password. With an email they
// get a code themselves. Without one, an admin makes it here and passes it on.
//   waiting: until when the last code made here works, if it's still unused
export default function PasswordCode({ customer, name, waiting, onMade }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(null);

  if (canEmail(customer.email)) {
    return <ManageRow title="Forgotten password" text="They can get a code by email. It's under “I forgot my password” on the sign-in page." />;
  }

  const make = async () => {
    setBusy(true);
    try {
      setMade(await makePasswordCode(customer.id));
      onMade();
    } catch (err) {
      toast(apiErrorMessage(err, "Couldn't make the code. Please try again."), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ManageRow
      title="Forgotten password"
      text={
        waiting
          ? `They have a code that works until ${weekdayTime(waiting)}. If you make another, that one stops working.`
          : `${customer.email ? "Their email isn't complete" : "We have no email for them"}, so the site can't send them a code. Make one here and pass it on.`
      }
    >
      <Button variant="outline" icon="lock-key" loading={busy} onClick={make}>{waiting ? "Make another code" : "Make a password code"}</Button>
      {made && <CodeSheet customer={customer} name={name} made={made} onClose={() => setMade(null)} />}
    </ManageRow>
  );
}

// The code, once. The WhatsApp link fills it in for them and goes straight to
// choosing a new password.
function CodeSheet({ customer, name, made, onClose }) {
  const { user } = useAuth();
  const until = weekdayTime(made.expiresAt);
  const link = `${shareUrl}/verify-reset-code#${new URLSearchParams({ to: localPhone(customer.phone), code: made.code })}`;
  const [text, setText] = useState(
    `${hello(customer, user)} Tap this link to choose a new password: ${link}\n\nYour code is ${made.code}. It works until ${until}. Please don't share it with anyone.`
  );
  const chat = whatsappLink(customer.phone, text);

  return (
    <Modal
      title={`Password code for ${name}`}
      description={`It works until ${until}, or until they choose a new password.`}
      onClose={onClose}
      footer={
        <div className="grid sm:grid-cols-2 gap-2.5">
          {chat && <Button href={chat} target="_blank" rel="noreferrer" icon="whatsapp-logo">Open WhatsApp</Button>}
          <Button variant="outline" icon="phone" href={`tel:${customer.phone}`}>Call {customer.phone}</Button>
        </div>
      }
    >
      <p className="price tnum text-center text-5xl rounded-card bg-frost-100 py-5 mb-5">{made.code.slice(0, 3)} {made.code.slice(3)}</p>
      {chat ? (
        <Field label="WhatsApp message" hint="WhatsApp opens with it typed, and you press send.">
          {(p) => <textarea {...p} rows={8} value={text} onChange={(e) => setText(e.target.value)} className="input" />}
        </Field>
      ) : (
        <Notice tone="warning">{customer.phone} isn't a number WhatsApp can open.</Notice>
      )}
      <p className="mt-4 text-[15px] text-navy-900/75">
        On a call? Ask them to press “I forgot my password” on the sign-in page, type their phone number, and then type this code.
      </p>
    </Modal>
  );
}
