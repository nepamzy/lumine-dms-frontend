import { Badge } from "../ui";
import ContactButtons from "../dash/ContactButtons";

// Same email or phone, signed up again after an earlier account was removed.
export function AccountNo({ person }) {
  const n = Number(person.prior_accounts_count) + 1;
  return n > 1 ? <Badge>Account {n}</Badge> : null;
}

// Name, badges and ways to reach somebody, with the main buttons beside them.
export function PersonHead({ person, name, kind, badges, actions }) {
  return (
    <div className="mt-1 mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-2xl sm:text-[1.75rem] leading-tight break-words">{name}</h2>
        <p className="text-navy-900/75">{[name !== person.full_name && person.full_name, kind].filter(Boolean).join(", ")}</p>
        {badges && <div className="flex flex-wrap gap-1.5 mt-2 empty:hidden">{badges}</div>}
        <ContactButtons phone={person.phone} email={person.email} className="mt-3" />
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

// What's on somebody's account. Lines with nothing in them say so when `must`
// is set and are left out otherwise.
//   rows: [[label, value, must?]]
export function Details({ rows }) {
  const list = rows.filter(([, value, must]) => value || must);
  return (
    <dl className="panel px-4 sm:px-5 divide-y divide-frost-200">
      {list.map(([label, value]) => (
        <div key={label} className="py-3 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-sm sm:text-[15px] text-navy-900/70">{label}</dt>
          <dd className={`font-semibold break-words ${value ? "" : "font-normal text-navy-900/70"}`}>{value || "Not given"}</dd>
        </div>
      ))}
    </dl>
  );
}

// Changes an admin can make to an account: what it is now, and one button if
// there's something for them to do.
export function ManageList({ children }) {
  return <ul className="panel divide-y divide-frost-200">{children}</ul>;
}

export function ManageRow({ title, text, children }) {
  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-x-6 gap-y-3 p-4 sm:px-5">
      <div className="flex-1 min-w-0">
        <p className="font-bold">{title}</p>
        <p className="text-[15px] text-navy-900/75">{text}</p>
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </li>
  );
}
