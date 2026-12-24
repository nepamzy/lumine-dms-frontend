import { useState } from "react";
import useAction from "../../hooks/useAction";
import { findIn } from "../dash/OrderBrowser";
import { Badge, Button, Modal, Notice, SearchBox } from "../ui";

// Choose one person from a list. Nothing changes until the button at the
// bottom is pressed, and that button says exactly what will happen.
//   options: [{ id, name, sub }]   value: who it is now ("" for nobody)
//   none: what choosing nobody is called, if that's allowed
//   actionLabel(option): the words on the button
//   noteOf(option): { tone, text } worth knowing before pressing it, if any
//   onSave(id): makes the change; the sheet closes itself when it worked
export default function PickerModal({ title, description, options, value, none, noteOf, actionLabel, onSave, onClose }) {
  const now = value || "";
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(now);
  const { busy, error, run } = useAction();
  const all = none ? [{ id: "", name: none }, ...options] : options;
  const list = all.filter((o) => findIn(q, o.name, o.sub));
  const chosen = all.find((o) => o.id === picked);
  const changed = Boolean(chosen) && picked !== now;
  const note = changed && noteOf?.(chosen);

  const save = async () => {
    if (await run(() => onSave(picked || null, chosen))) onClose();
  };

  return (
    <Modal
      title={title}
      description={description}
      onClose={onClose}
      dismissible={!busy}
      footer={
        <>
          {note && !error && <Notice tone={note.tone} role="status" className="mb-3">{note.text}</Notice>}
          {error && <Notice tone="danger" className="mb-3">{error}</Notice>}
          <Button full loading={busy} disabled={!changed} onClick={save}>{changed ? actionLabel(chosen) : "Choose from the list"}</Button>
        </>
      }
    >
      {all.length > 7 && <SearchBox value={q} onChange={setQ} placeholder="Search a name or state" className="mb-3" />}
      <div role="radiogroup" aria-label={title} className="flex flex-col gap-2">
        {list.map((o) => {
          const on = o.id === picked;
          return (
            <label key={o.id || "none"} className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[56px] rounded-ctl border cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy-600 ${on ? "border-navy-900 bg-frost-100" : "border-frost-200 hover:border-frost-400"}`}>
              <input type="radio" name="person" checked={on} onChange={() => setPicked(o.id)} className="sr-only" />
              <span aria-hidden="true" className={`shrink-0 w-[22px] h-[22px] rounded-full border-2 inline-flex items-center justify-center ${on ? "border-navy-900" : "border-frost-400"}`}>
                {on && <span className="w-2.5 h-2.5 rounded-full bg-navy-900" />}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold leading-snug break-words">{o.name}</span>
                {o.sub && <span className="block text-sm text-navy-900/70">{o.sub}</span>}
              </span>
              {o.id === now && <Badge>Now</Badge>}
            </label>
          );
        })}
        {list.length === 0 && <p className="text-[15px] text-navy-900/75 py-2">Nobody matches “{q}”.</p>}
      </div>
    </Modal>
  );
}
