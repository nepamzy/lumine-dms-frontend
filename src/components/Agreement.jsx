import { getDistributorAgreement } from "../api/auth";
import useLoad from "../hooks/useLoad";
import Loaded from "./dash/Loaded";

const longDate = () => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date());

// The distribution agreement with the applicant's own details filled in as they
// type them, with their batch ticked. New distributors join in batch B.
export default function Agreement({ business, address, state, localGovernment, batch = "B" }) {
  const agreement = useLoad(getDistributorAgreement, []);
  const values = {
    date: longDate(),
    business: business?.trim() || "(your business name)",
    address: address?.trim() || "(your address)",
    area: state ? [localGovernment, `${state} State`].filter(Boolean).join(", ") : "(your area)",
    ...Object.fromEntries(["A", "B", "C", "D"].map((letter) => [letter, batch === letter ? "X" : " "])),
  };
  return (
    <Loaded from={agreement} rows={3}>
      {(blocks) => (
        <div tabIndex={0} role="region" aria-label="Distribution agreement" className="max-h-[360px] overflow-y-auto rounded-ctl border border-frost-300 bg-white p-4 sm:p-5 text-[15px] leading-relaxed">
          {blocks.map((b, i) => {
            const text = b.text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);
            return b.kind === "h" ? <h3 key={i} className="font-bold text-center mt-4 first:mt-0">{text}</h3> : <p key={i} className="mt-3">{text}</p>;
          })}
        </div>
      )}
    </Loaded>
  );
}
