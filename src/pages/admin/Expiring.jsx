import { flavourOf, prettyName } from "../../utils/flavours";
import { day } from "../../utils/dates";
import { EmptyState, SectionTitle } from "../../components/ui";
import Bottle from "../../components/shop/Bottle";
import DaysLeft from "../../components/dash/DaysLeft";
import Loaded from "../../components/dash/Loaded";

// Stock (not orders) that reaches its expiry date within 30 days.
export default function Expiring({ batches }) {
  return (
    <section>
      <SectionTitle title="Expiring batches">Bottles in your stock with 30 days or less to go. Sell these first.</SectionTitle>
      <Loaded from={batches} rowClass="h-[92px]" empty={<EmptyState icon="calendar-blank" title="Nothing is close to expiring">Any batch with 30 days or less to go shows here.</EmptyState>}>
        {(rows) => (
          <ul className="panel divide-y divide-frost-200">
            {rows.map((b) => (
              <li key={b.id} className="flex items-center gap-4 p-4 sm:px-5">
                <span className="shrink-0 w-14 h-[68px] rounded-ctl flex items-end justify-center overflow-hidden" style={{ background: flavourOf(b.product_name).tint }}>
                  <Bottle name={b.product_name} size="50cl" cm="2.9px" small alt="" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold leading-snug">{prettyName(b.product_name)}</span>
                  <span className="block text-[15px] text-navy-900/70">{Number(b.quantity_on_hand).toLocaleString()} bottles in batch {b.batch_number}</span>
                  <span className="block text-sm text-navy-900/70">Good until {day(b.expiry_date)}</span>
                </span>
                <DaysLeft days={b.daysRemaining} band={b.band} />
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </section>
  );
}
