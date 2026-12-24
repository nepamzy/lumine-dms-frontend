import { naira, packUnits } from "../../utils/pricing";
import { sizeLabel } from "../../utils/flavours";

// The ticket on the edge of the shelf. White is the normal price; gold means
// this buyer pays less than the normal price, with the old one crossed out.
export default function PriceTicket({ size, price, was, unavailable = false, loading = false, big = false }) {
  const units = packUnits(size);
  const special = was && was > price;
  return (
    <span
      className={`block w-full rounded-ticket px-2 sm:px-3 py-1.5 sm:py-2 text-left text-navy-900 shadow-ticket ${
        unavailable ? "bg-frost-100" : special ? "bg-gold-500" : "bg-white"
      }`}
    >
      <span className="flex items-baseline justify-between gap-1">
        <span className="font-display font-extrabold text-[15px] sm:text-lg leading-tight">{sizeLabel(size)}</span>
        {special && !unavailable && <s className="tnum text-[13px] sm:text-sm text-navy-900/75">{naira(was)}</s>}
      </span>
      {unavailable ? (
        <span className="block font-bold text-[15px] leading-tight py-1">Not available</span>
      ) : loading ? (
        <span className="skeleton block h-7 my-1 w-4/5" />
      ) : (
        <span className={`price block leading-none ${big ? "text-[2rem] sm:text-[2.6rem]" : "text-[1.6rem] sm:text-[2.1rem]"}`}>{naira(price)}</span>
      )}
      <span className="block text-[13px] leading-tight mt-0.5 text-navy-900/80 whitespace-nowrap">
        {unavailable ? "Tap to ask when" : `pack of ${units}`}
      </span>
    </span>
  );
}
