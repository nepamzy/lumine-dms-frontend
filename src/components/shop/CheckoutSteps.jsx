import { Icon } from "../ui";

const STEPS = ["Cart", "Place order", "Pay"];

export default function CheckoutSteps({ current }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3 text-[15px] mb-5" aria-label="Steps to order">
      {STEPS.map((s, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li key={s} aria-current={on ? "step" : undefined} className="flex items-center gap-2 sm:gap-3">
            <span className={`inline-flex items-center gap-1.5 ${on ? "font-bold" : done ? "text-navy-900/80" : "text-navy-900/70"}`}>
              <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[13px] font-bold ${on ? "bg-navy-900 text-white" : done ? "bg-status-success text-white" : "bg-frost-200"}`}>
                {done ? <Icon name="check" size={14} /> : i + 1}
              </span>
              {s}
            </span>
            {i < STEPS.length - 1 && <span aria-hidden="true" className="w-5 sm:w-10 h-px bg-frost-400" />}
          </li>
        );
      })}
    </ol>
  );
}
