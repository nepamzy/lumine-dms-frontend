import STATE_LGAS from "../data/nigeria-states-lgas.json";
import { Field } from "./ui";

// State, then the local governments in that state. Nothing is chosen in
// advance: a pre-filled answer nobody looks at sends customers to the wrong rep.
//   onChange({ state, localGovernment })
export default function PlaceFields({ state, localGovernment, onChange, required = true, stateLabel = "State", lgaLabel = "Local government", className = "grid sm:grid-cols-2 gap-x-4 gap-y-5" }) {
  const lgas = STATE_LGAS[state] || [];
  return (
    <div className={className}>
      <Field label={stateLabel}>
        {(p) => (
          <select {...p} required={required} value={state || ""} onChange={(e) => onChange({ state: e.target.value, localGovernment: "" })} className="input">
            <option value="">Choose</option>
            {state && !STATE_LGAS[state] && <option value={state}>{state}</option>}
            {Object.keys(STATE_LGAS).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </Field>
      <Field label={lgaLabel}>
        {(p) => (
          <select {...p} required={required && lgas.length > 0} disabled={!state} value={localGovernment || ""} onChange={(e) => onChange({ state, localGovernment: e.target.value })} className="input disabled:bg-frost-50 disabled:text-navy-900/70">
            <option value="">{state ? "Choose" : "Choose a state first"}</option>
            {localGovernment && !lgas.includes(localGovernment) && <option value={localGovernment}>{localGovernment}</option>}
            {lgas.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        )}
      </Field>
    </div>
  );
}
