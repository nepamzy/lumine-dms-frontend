import { Link } from "react-router-dom";
import { Icon } from "./ui";
import { CUSTOMER_FIRST_PAYMENT_PERCENT, DELIVERY_WORKING_DAYS, EDIT_WINDOW_HOURS } from "../utils/orderRules";

// Every answer here describes what the site and the order rules actually do.
// If a rule changes on the server, change the answer too.
const FAQS = [
  {
    q: "What is the smallest order?",
    a: "A quarter pack: 6 bottles of 35cl or 50cl, or 3 bottles of 1 litre. A full pack is 24 bottles of 35cl or 50cl, or 12 of 1 litre. From there you go up a quarter pack at a time.",
  },
  {
    q: "How do I pay?",
    a: `On your order page, by card, bank transfer or USSD through Paystack. Your first payment has to be at least ${CUSTOMER_FIRST_PAYMENT_PERCENT}% of the order. After that you can pay the rest in any amounts you like. We don't take cash, or payments made anywhere outside your order page.`,
  },
  {
    q: "When will my order arrive?",
    a: `Within ${DELIVERY_WORKING_DAYS} working days of placing it. Your order page shows each step as it happens: placed, in production, on the way, received.`,
  },
  {
    q: "What if I haven't finished paying when it arrives?",
    a: "If less than 65% is paid when it arrives, you have 2 weeks to pay the rest. You can place your next order once this one is fully paid.",
  },
  {
    q: "Can I change or cancel an order?",
    a: `Yes, for ${EDIT_WINDOW_HOURS} hours after you place it. After that it has gone into production and can't be changed. Sales reps and distributors can change an order, and ask us when one has to be cancelled.`,
  },
  {
    q: "Do I have to wait for my account to be approved?",
    a: "Not as a customer. Open your account and order straight away. Distributors and sales reps are checked by our team first, and can sign in once they're approved.",
  },
  {
    q: "What does “Not available” on a bottle mean?",
    a: (
      <>
        That size is off for now. <Link to="/contact" className="link">Get in touch with the team</Link> and we'll tell you when it's back.
      </>
    ),
  },
  {
    q: "Can I use Lumine like an app?",
    a: "Yes. Tap “Install app” at the top of the page and Lumine goes on your home screen. Once you're signed in, tap the bell to get alerts about your orders.",
  },
  {
    q: "Who makes Lumine?",
    a: "Bonchris Industry Nig. Ltd, in Kaduna. Lumine supplies supermarkets, restaurants, hotels, pharmacies, retailers and homes across Nigeria.",
  },
];

export default function FAQ() {
  return (
    <section id="faqs" className="max-w-page mx-auto px-5 sm:px-6 py-14 lg:py-20 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
      <div>
        <h2 className="text-4xl lg:text-5xl leading-[0.98]">Questions people ask</h2>
        <p className="mt-4 text-lg text-navy-900/80 max-w-[24rem]">
          Can't find yours? <Link to="/contact" className="link">Ask us</Link> or call{" "}
          <a href="tel:+2347031102978" className="link tnum whitespace-nowrap">+234 703 110 2978</a>.
        </p>
      </div>
      <div className="mt-6 lg:mt-0 border-b border-frost-300">
        {FAQS.map((item) => (
          <details key={item.q} className="group border-t border-frost-300">
            <summary className="flex items-center justify-between gap-4 py-4 sm:py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded-lg">
              <h3 className="font-body !font-bold text-lg leading-snug">{item.q}</h3>
              <Icon name="plus" size={20} className="text-navy-700 transition-transform duration-200 group-open:rotate-45" />
            </summary>
            <p className="pb-5 pr-9 text-navy-900/85 max-w-[62ch] leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
