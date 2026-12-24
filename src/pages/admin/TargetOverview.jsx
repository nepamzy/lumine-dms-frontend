import { Link, useSearchParams } from "react-router-dom";
import { getRepOrdersByMonth, getTargetOverviewForRep, listRepCycles } from "../../api/admin";
import useLoad from "../../hooks/useLoad";
import { useUrlState } from "../../hooks/useUrlState";
import { day, dayShort } from "../../utils/dates";
import { packsCount, packsText } from "../../utils/pricing";
import { cycleNow, inCycle, TARGET_PACKS } from "../../utils/target";
import { Badge, EmptyState, Icon, ProgressBar, SearchBox, SectionTitle } from "../../components/ui";
import Money from "../../components/Money";
import BackLink from "../../components/dash/BackLink";
import Loaded from "../../components/dash/Loaded";
import { findIn } from "../../components/dash/OrderBrowser";
import { personLink, shownName } from "../../components/admin/book";

const packsIn = (orders) => orders.reduce((s, o) => s + Number(o.packs), 0);
const allOrders = (byMonth) => byMonth.months.flatMap((m) => m.orders);
const tone = (packs) => (packs >= TARGET_PACKS ? "bg-status-success" : "bg-navy-600");

// Runs a few at a time so a long list of reps doesn't hit the server at once.
async function each(list, work, atOnce = 3) {
  const out = [];
  const queue = list.map((item, i) => [item, i]);
  await Promise.all(
    Array.from({ length: atOnce }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) out[next[1]] = await work(next[0]).catch(() => null);
    })
  );
  return out;
}

export default function TargetOverview({ team }) {
  const [params] = useSearchParams();
  const person = params.get("person");
  const reps = (team.data || []).filter((d) => d.distributor_type === "sales_rep" && d.approval_status === "approved");
  if (person) return <Rep key={person} id={person} rep={reps.find((r) => r.id === person)} team={team} />;
  return (
    <section>
      <SectionTitle title="Target overview">
        Packs sold in each sales rep's own month, which starts on the day they were approved. The target is {TARGET_PACKS} packs, and an order counts once it's paid in full.
      </SectionTitle>
      <Loaded from={team} rowClass="h-[92px]">
        {() =>
          reps.length === 0 ? (
            <EmptyState icon="target" title="No sales reps yet">Once you approve a sales rep their target shows here.</EmptyState>
          ) : (
            <Reps key={reps.map((r) => r.id).join()} reps={reps} />
          )
        }
      </Loaded>
    </section>
  );
}

function Reps({ reps }) {
  const [q, setQ] = useUrlState("q", "");
  const progress = useLoad(() =>
    each(reps, async (rep) => {
      const cycle = cycleNow(rep.approved_at);
      if (!cycle) return { rep, cycle };
      const mine = allOrders(await getRepOrdersByMonth(rep.id));
      return {
        rep,
        cycle,
        packs: packsIn(mine.filter((o) => inCycle(o.paid_in_full_at, cycle))),
        unpaid: packsIn(mine.filter((o) => !o.paid_in_full && inCycle(o.created_at, cycle))),
      };
    }).then((rows) => rows.map((r, i) => r || { rep: reps[i], failed: true }))
  );

  return (
    <Loaded from={progress} rows={Math.min(6, reps.length)} rowClass="h-[92px]">
      {(rows) => {
        const list = rows.filter((r) => findIn(q, r.rep.full_name, r.rep.business_name, r.rep.phone)).sort((a, b) => (b.packs || 0) - (a.packs || 0));
        return (
          <>
            {reps.length > 6 && <SearchBox value={q} onChange={setQ} placeholder="Search a sales rep" className="mb-3" />}
            {list.length === 0 && <p className="panel p-5 text-[15px]">No sales rep matches “{q}”.</p>}
            {list.length > 0 && (
              <ul className="panel divide-y divide-frost-200">
                {list.map(({ rep, cycle, packs, unpaid, failed }) => (
                  <li key={rep.id}>
                    <Link to={personLink("target-overview", rep.id)} state={{ inside: true }} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                      <span className="flex-1 min-w-0">
                        <span className="flex items-baseline justify-between gap-4">
                          <span className="font-bold leading-snug break-words min-w-0">{shownName(rep)}</span>
                          {!failed && cycle && <span className="shrink-0"><span className="price text-xl">{packsCount(packs)}</span> <span className="text-[15px] text-navy-900/70">of {TARGET_PACKS} packs</span></span>}
                        </span>
                        {failed || !cycle ? (
                          <span className="block text-[15px] text-navy-900/70 mt-1">{failed ? "Couldn't load this one. Open it to try again." : "No approval date saved, so their month can't be worked out."}</span>
                        ) : (
                          <>
                            <ProgressBar percent={(packs / TARGET_PACKS) * 100} tone={tone(packs)} label={`${shownName(rep)}, packs sold this month`} className="mt-2" />
                            <span className="flex flex-wrap justify-between gap-x-4 text-sm text-navy-900/70 mt-1.5">
                              <span>{unpaid > 0 && `${packsText(unpaid)} more ordered, not fully paid`}</span>
                              <span>{dayShort(cycle.start)} to {dayShort(cycle.end)}</span>
                            </span>
                          </>
                        )}
                      </span>
                      <Icon name="caret-right" size={18} className="text-navy-900/40" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        );
      }}
    </Loaded>
  );
}

// One rep, one of their months at a time.
function Rep({ id, rep }) {
  const [picked, setPicked] = useUrlState("cycle", "");
  const cycles = useLoad(() => listRepCycles(id), [id]);
  const list = cycles.data || [];
  const current = list.find((c) => c.isCurrent) || list[list.length - 1];
  const cycle = list.find((c) => String(c.index) === picked) || current;

  return (
    <div>
      <BackLink to="/admin?tab=target-overview">Target overview</BackLink>
      <h2 className="mt-1 text-2xl sm:text-[1.75rem] leading-tight break-words">{rep ? shownName(rep) : "Sales rep"}</h2>
      {rep && <p className="text-navy-900/75 mb-5">{[shownName(rep) !== rep.full_name && rep.full_name, rep.phone].filter(Boolean).join(", ")}</p>}
      <Loaded from={cycles} rows={1} rowClass="h-40">
        {() => (
          <>
            <label className="block mb-5 max-w-sm">
              <span className="block text-[15px] font-semibold mb-1.5">Month</span>
              <select value={String(cycle.index)} onChange={(e) => setPicked(e.target.value === String(current.index) ? "" : e.target.value)} className="input font-semibold">
                {[...list].reverse().map((c) => <option key={c.index} value={c.index}>{day(c.start)} to {day(c.end)}{c.isCurrent ? " (now)" : ""}</option>)}
              </select>
            </label>
            <Cycle key={cycle.index} id={id} cycle={cycle} />
          </>
        )}
      </Loaded>
    </div>
  );
}

// What's settled (moved here when the calendar month closed) plus what's fully
// paid already and will settle when this month closes.
function Cycle({ id, cycle }) {
  const load = useLoad(
    async () => {
      const [settled, byMonth] = await Promise.all([getTargetOverviewForRep(id, cycle.index), getRepOrdersByMonth(id)]);
      const done = new Set(settled.orders.map((o) => o.id));
      const waiting = allOrders(byMonth).filter((o) => !done.has(o.id) && inCycle(o.paid_in_full_at, cycle));
      return { settled: settled.orders, waiting };
    },
    [id, cycle.index],
    { every: 60000 }
  );

  return (
    <Loaded from={load} rows={2} rowClass="h-32">
      {({ settled, waiting }) => {
        const orders = [...waiting.map((o) => ({ ...o, waiting: true })), ...settled].sort((a, b) => new Date(b.paid_in_full_at) - new Date(a.paid_in_full_at));
        const packs = packsIn(orders);
        const value = orders.reduce((s, o) => s + Number(o.total_amount), 0);
        return (
          <>
            <div className="rounded-card bg-navy-900 text-white p-5 sm:p-6 mb-6">
              <p><span className="price text-[2.75rem] sm:text-5xl leading-none">{packsCount(packs)}</span> <span className="text-lg text-white/85">of {TARGET_PACKS} packs</span></p>
              <div role="progressbar" aria-label="Packs sold towards the target" aria-valuemin={0} aria-valuemax={TARGET_PACKS} aria-valuenow={Math.min(TARGET_PACKS, packs)} className="h-3 rounded-full bg-white/20 overflow-hidden mt-4">
                <div className="h-full rounded-full bg-gold-500" style={{ width: `${Math.min(100, (packs / TARGET_PACKS) * 100)}%` }} />
              </div>
              <p className="mt-3 text-[15px] text-white/85">
                {orders.length} fully paid {orders.length === 1 ? "order" : "orders"}, worth <Money whole value={value} />.
                {packs >= TARGET_PACKS ? " Target reached." : ` ${packsText(TARGET_PACKS - packs)} to go.`}
              </p>
            </div>
            {orders.length === 0 ? (
              <EmptyState icon="target" title="No fully paid orders in this month yet">An order counts in the month its last payment came in, not the month it was placed.</EmptyState>
            ) : (
              <>
                <ul className="panel divide-y divide-frost-200">
                  {orders.map((o) => (
                    <li key={o.id}>
                      <Link to={`/orders/${o.id}`} className="flex items-center gap-4 p-4 sm:px-5 hover:bg-frost-50 transition-colors">
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold leading-snug break-words">{o.is_own_order ? "Their own order" : o.customer_business_name || o.customer_name}</span>
                          <span className="block text-[15px] text-navy-900/70 tnum">{o.order_number}, <span className="whitespace-nowrap">paid {dayShort(o.paid_in_full_at)}</span></span>
                          {o.waiting && <Badge icon="clock" className="mt-1">Settles when the month closes</Badge>}
                        </span>
                        <span className="text-right shrink-0">
                          <span className="price block text-xl leading-tight">{packsText(o.packs)}</span>
                          <span className="block text-[15px] text-navy-900/70"><Money value={o.total_amount} /></span>
                        </span>
                        <Icon name="caret-right" size={18} className="text-navy-900/40" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-navy-900/70">An order counts in the month its last payment came in, not the month it was placed.</p>
              </>
            )}
          </>
        );
      }}
    </Loaded>
  );
}
