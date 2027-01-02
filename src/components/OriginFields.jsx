import PlaceFields from "./PlaceFields";
import { Field } from "./ui";

// Where a sales rep or distributor is from, asked before where they work.
export default function OriginFields({ form, setForm, className = "grid sm:grid-cols-2 gap-x-4 gap-y-5" }) {
  const text = (key, label, extra = "") => (
    <Field label={label} className={extra}>
      {(p) => <input {...p} required value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} className="input" autoComplete="off" />}
    </Field>
  );
  return (
    <div className={className}>
      <PlaceFields
        className="contents"
        state={form.stateOfOrigin}
        localGovernment={form.lgaOfOrigin}
        onChange={(place) => setForm((f) => ({ ...f, stateOfOrigin: place.state, lgaOfOrigin: place.localGovernment }))}
      />
      {text("hometown", "Town")}
      {text("village", "Village")}
      {text("landmark", "Nearest landmark", "sm:col-span-2")}
    </div>
  );
}
