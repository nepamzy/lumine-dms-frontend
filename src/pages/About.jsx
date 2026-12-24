import { Fragment } from "react";
import Seo from "../components/Seo";
import Bottle from "../components/shop/Bottle";
import WorkWithUs from "../components/home/WorkWithUs";
import { Button, Icon } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { SIZE_ORDER } from "../utils/flavours";

const VALUES = [
  { icon: "seal-check", title: "Quality first", text: "Every product meets the highest standards of freshness and safety, and every batch is tested before it leaves us." },
  { icon: "users-three", title: "Customers come first", text: "We listen, we adapt, and we deliver what our partners need." },
  { icon: "eye", title: "Nothing hidden", text: "The price is on every bottle in the shop, and your order page shows where your yoghurt is at." },
  { icon: "truck", title: "Reliable supply", text: "A steady supply you can build your own business on." },
];

export default function About() {
  const { user } = useAuth();
  return (
    <div>
      <Seo
        title="About"
        description="Learn about Lumine and Bonchris Industry Nig. Ltd — quality yoghurt, transparent pricing, and a reliable distribution network across Nigeria."
        path="/about"
      />

      <section className="text-white overflow-hidden" style={{ background: "radial-gradient(80% 90% at 50% 100%, #2458cf 0%, #143a94 48%, #0a2357 100%)" }}>
        <div className="max-w-page mx-auto px-5 sm:px-6 pt-12 sm:pt-16 lg:pt-20">
          <h1 className="text-[2.9rem] sm:text-6xl lg:text-[5.2rem] leading-[0.94]">
            <span className="block">Made in Kaduna.</span> <span className="block">Poured across Nigeria.</span>
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-white/90 max-w-[34rem]">
            Lumine is on a mission to nourish Nigeria with fresh, premium yoghurt, brought with care from our own production to your table.
          </p>

          {/* The whole family at its true relative size, on one shelf. */}
          <div className="mt-10 sm:mt-14 flex justify-between items-end [--cm:clamp(4.6px,1.42vw,17px)]" role="img" aria-label="All nine Lumine bottles in a row: Full Cream, Lite and Sugar Free, each in 35cl, 50cl and 1 litre">
            {["Full Cream", "Lite", "Sugar Free"].map((name) => (
              <Fragment key={name}>
                {SIZE_ORDER.map((size) => (
                  <Bottle key={size} name={name} size={size} cm="var(--cm)" alt="" eager />
                ))}
              </Fragment>
            ))}
          </div>
        </div>
        <div className="shelf-lip" aria-hidden="true" />
        <div className="bg-navy-900">
          <ul className="max-w-page mx-auto px-5 sm:px-6 grid grid-cols-3 text-center py-3.5 font-display font-extrabold text-base sm:text-2xl">
            <li>Full Cream</li>
            <li>Lite</li>
            <li>Sugar Free</li>
          </ul>
        </div>
      </section>

      <section className="bg-white">
        <div className="max-w-page mx-auto px-5 sm:px-6 py-14 lg:py-20 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div>
            <h2 className="text-4xl lg:text-5xl leading-[0.98]">How it started</h2>
            <p className="mt-6 flex items-end gap-3">
              <span className="price text-[6.5rem] sm:text-[8rem] leading-[0.72] text-navy-700">10+</span>
              <span className="font-bold text-lg leading-tight pb-0.5">years of<br />making yoghurt</span>
            </p>
          </div>
          <div className="mt-8 lg:mt-0 text-lg leading-relaxed max-w-[38rem] flex flex-col gap-5">
            <p>Lumine started with a simple belief: every Nigerian deserves fresh, high-quality yoghurt.</p>
            <p>
              We began as a small production unit in Kaduna. Today supermarkets, restaurants, hotels and homes across all 36 states and the FCT get their yoghurt from us and from the distributors who work with us.
            </p>
            <p>
              We make it the careful, traditional way with modern equipment, so it comes out creamy every time. Every batch is quality-tested before it reaches our network of trusted distributors.
            </p>
            <p>Lumine is made by Bonchris Industry Nig. Ltd.</p>
          </div>
        </div>
      </section>

      <section className="max-w-page mx-auto px-5 sm:px-6 py-14 lg:py-20">
        <h2 className="text-4xl lg:text-5xl leading-[0.98]">What you can hold us to</h2>
        <ul className="mt-8 grid sm:grid-cols-2 gap-x-12">
          {VALUES.map((v) => (
            <li key={v.title} className="flex gap-5 py-6 border-t border-frost-300">
              <Icon name={v.icon} size={34} className="text-navy-700 mt-0.5" />
              <div>
                <h3 className="text-2xl leading-tight">{v.title}</h3>
                <p className="mt-1.5 text-navy-900/80 max-w-[28rem]">{v.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button to="/catalog" size="lg">Shop yoghurt</Button>
          <Button to="/contact" size="lg" variant="outline">Talk to us</Button>
        </div>
      </section>

      {!user && <WorkWithUs />}
    </div>
  );
}
