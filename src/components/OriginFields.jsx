import PlaceFields from "./PlaceFields";
import { Field } from "./ui";

// Where a sales rep or distributor is from, asked before where they live now.
export default function OriginFields({ form, setForm, className = "grid sm:grid-cols-2 gap-x-4 gap-y-5" }) {
  return (
    <div className={className}>
      <PlaceFields
        className="contents"
        stateLabel="State of origin"
        lgaLabel="Local government of origin"
        state={form.stateOfOrigin}
        localGovernment={form.lgaOfOrigin}
        onChange={(place) => setForm((f) => ({ ...f, stateOfOrigin: place.state, lgaOfOrigin: place.localGovernment }))}
      />
      <Field label="Hometown" className="sm:col-span-2">
        {(p) => <input {...p} required value={form.hometown} onChange={(e) => setForm((f) => ({ ...f, hometown: e.target.value }))} className="input" autoComplete="off" />}
      </Field>
    </div>
  );
}
