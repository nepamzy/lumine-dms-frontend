import { Field } from "./ui";

// The rest of "About you" for a sales rep or distributor.
export default function ContactFields({ form, setForm }) {
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  return (
    <>
      <Field label="WhatsApp number" className="sm:col-span-2">
        {(p) => <input {...p} required type="tel" inputMode="tel" pattern="\+?[0-9 \-]{10,17}" title="A phone number, for example 08012345678" value={form.whatsapp} onChange={set("whatsapp")} className="input tnum" placeholder="08012345678" autoComplete="off" />}
      </Field>
      <Field label="Residential address" hint="Where you live." className="sm:col-span-2">
        {(p) => <textarea {...p} required rows={2} value={form.residentialAddress} onChange={set("residentialAddress")} className="input !min-h-[84px]" autoComplete="off" />}
      </Field>
    </>
  );
}
