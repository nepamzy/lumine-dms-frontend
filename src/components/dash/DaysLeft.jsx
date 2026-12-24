const BAND = {
  green: "bg-status-success-soft text-status-success",
  yellow: "bg-status-warning-soft text-status-warning",
  red: "bg-status-danger-soft text-status-danger",
};

// A big day count in its warning colour, with the word under it so the colour
// is never the only clue.
export default function DaysLeft({ days, band }) {
  const over = days <= 0;
  return (
    <span className={`shrink-0 w-[74px] rounded-ctl py-2 text-center ${BAND[over ? "red" : band] || BAND.red}`}>
      <span className="price block text-[1.7rem] leading-none">{over ? "0" : days}</span>
      <span className="block text-[13px] font-semibold leading-tight mt-0.5">{over ? "expired" : days === 1 ? "day left" : "days left"}</span>
    </span>
  );
}
