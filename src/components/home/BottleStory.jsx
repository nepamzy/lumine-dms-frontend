import trio from "../../assets/bottles/trio.webp";
import { Icon } from "../ui";
import { FLAVOURS } from "../../utils/flavours";

function Promise({ icon, title, children, onTap }) {
  return (
    <li className="flex items-center gap-4 py-4 border-t border-white/20 first:border-t-0 lg:first:border-t">
      <span onClick={onTap} className="w-12 h-12 rounded-full bg-white/10 inline-flex items-center justify-center shrink-0 cursor-default select-none text-gold-500">
        <Icon name={icon} size={26} />
      </span>
      <div>
        <h3 className="text-2xl leading-tight">{title}</h3>
        <p className="mt-0.5 text-white/85">{children}</p>
      </div>
    </li>
  );
}

export default function BottleStory({ onQualityTap }) {
  return (
    <section className="relative text-white overflow-hidden" style={{ background: FLAVOURS.full.field }}>
      <div className="max-w-page mx-auto px-5 sm:px-6 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10 lg:items-end">
        <div className="pt-14 pb-4 lg:py-20 lg:self-center">
          <h2 className="text-4xl lg:text-6xl leading-[0.95]">
            No stabilisers.
            <br />
            No preservatives.
          </h2>
          <p className="mt-4 text-lg text-white/90 max-w-[30rem]">Real vanilla yoghurt in three kinds: Full Cream, Lite and Sugar Free.</p>
          <ul className="mt-5 lg:mt-8 lg:border-b lg:border-white/20">
            <Promise icon="shield-check-fill" title="NAFDAC certified">Fully approved and certified for your safety.</Promise>
            {/* Three quick taps on this icon open the staff sign-in. */}
            <Promise icon="medal-fill" title="Premium quality" onTap={onQualityTap}>Made from trusted, quality dairy ingredients.</Promise>
            <Promise icon="truck-fill" title="Nationwide delivery">Fresh delivery across all 36 Nigerian states.</Promise>
          </ul>
        </div>
        <img
          src={trio}
          alt="One litre bottles of Lumine Lite, Full Cream and Sugar Free vanilla yoghurt standing side by side"
          width="1072"
          height="1212"
          loading="lazy"
          decoding="async"
          className="relative block mx-auto w-full max-w-[430px] lg:max-w-[620px] h-auto lg:pt-14"
        />
      </div>
      <div className="shelf-lip relative" aria-hidden="true" />
    </section>
  );
}
