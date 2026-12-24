import { Link } from "react-router-dom";
import { Icon } from "../ui";

const WAYS = [
  {
    to: "/register?role=customer",
    icon: "storefront",
    title: "Buy from us",
    text: "For shops, restaurants, hotels, pharmacies and anyone who wants a full fridge. Open an account and order straight away.",
  },
  {
    to: "/register?role=distributor",
    icon: "truck",
    title: "Become a distributor",
    text: "Buy at lower prices on bigger orders, resell in your area, and refer other distributors.",
  },
  {
    to: "/register?role=sales_rep",
    icon: "handshake",
    title: "Become a sales rep",
    text: "Bring in customers, order for them, and grow your own list.",
  },
];

export default function WorkWithUs() {
  return (
    <section className="bg-white">
      <div className="max-w-page mx-auto px-5 sm:px-6 py-14 lg:py-20 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
        <div>
          <h2 className="text-4xl lg:text-5xl leading-[0.98]">Join Lumine</h2>
          <p className="mt-4 text-lg text-navy-900/80 max-w-[24rem]">Three ways to work with us. Pick the one that fits you.</p>
        </div>
        <ul className="mt-6 lg:mt-0 border-b border-frost-200">
          {WAYS.map((w) => (
            <li key={w.to} className="border-t border-frost-200">
              <Link to={w.to} className="group flex items-center gap-4 sm:gap-6 py-5 sm:py-7 px-1 sm:px-4 rounded-lg hover:bg-frost-50 transition-colors">
                <Icon name={w.icon} size={36} className="text-navy-700" />
                <span className="flex-1 min-w-0">
                  <span className="block font-display font-extrabold text-2xl sm:text-3xl leading-tight">{w.title}</span>
                  <span className="block mt-1 text-navy-900/80">{w.text}</span>
                </span>
                <span aria-hidden="true" className="w-11 h-11 rounded-full bg-frost-100 inline-flex items-center justify-center shrink-0 group-hover:bg-gold-500 transition-colors">
                  <Icon name="caret-right" size={20} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
