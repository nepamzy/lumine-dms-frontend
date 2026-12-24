import { whatsappLink } from "../../utils/contact";
import { shareUrl } from "../../utils/site";
import { Button, SkeletonRows, useToast } from "../ui";

// Somebody's own sign-up link, with one tap to copy it and one to share it.
//   kind: "rep" (brings in customers) or "distributor" (brings in distributors)
export default function ReferralCard({ referral, kind, className = "" }) {
  const toast = useToast();
  if (!referral) return <SkeletonRows rows={1} className="h-52" />;
  const link = `${shareUrl}/register?${kind === "distributor" ? "role=distributor&" : ""}ref=${referral.referralCode}`;
  const text =
    kind === "distributor"
      ? `Buy Lumine yoghurt at distributor prices and resell it in your area. Sign up here: ${link}`
      : `Order Lumine yoghurt by the pack and have it delivered. Open your account here and I'll look after your orders: ${link}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copied");
    } catch {
      toast("Couldn't copy it. Press and hold the link to copy it yourself.", { tone: "error" });
    }
  };

  return (
    <section className={`rounded-card bg-gold-500 p-5 sm:p-6 ${className}`}>
      <h2 className="text-xl">{kind === "distributor" ? "Bring in other distributors" : "Your sign-up link"}</h2>
      <p className="mt-1.5 text-[15px] leading-relaxed">
        {kind === "distributor"
          ? "When a distributor signs up with this link, they're counted as brought in by you. You don't manage them."
          : "Customers who sign up with this link are yours from the start."}
      </p>
      <p className="mt-4 rounded-ctl bg-white/70 px-3.5 py-3 text-[15px] font-semibold break-all select-all">{link.replace(/^https?:\/\//, "")}</p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <Button variant="navy" icon="whatsapp-logo" href={whatsappLink(null, text)} target="_blank" rel="noreferrer">Share on WhatsApp</Button>
        <Button variant="outline" icon="copy" onClick={copy}>Copy link</Button>
      </div>
    </section>
  );
}
