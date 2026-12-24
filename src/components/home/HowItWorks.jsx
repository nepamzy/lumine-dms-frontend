import Crate from "../shop/Crate";
import { Icon } from "../ui";
import { CUSTOMER_FIRST_PAYMENT_PERCENT, DELIVERY_WORKING_DAYS } from "../../utils/orderRules";

function StepNumber({ n }) {
  return (
    <span className="relative inline-flex w-11 h-11 rounded-full shrink-0 items-center justify-center" style={{ "--cap": "#2340c0", "--cap-hi": "#5d78ea", "--cap-lo": "#13237a" }}>
      <span aria-hidden="true" className="crate-cap !opacity-100" style={{ transform: "none" }} />
      <span className="relative font-display font-extrabold text-xl text-white">{n}</span>
    </span>
  );
}

function Step({ n, title, children, picture }) {
  return (
    <li className="flex flex-col">
      <div className="md:h-[190px] flex items-center">{picture}</div>
      <div className="flex items-center gap-3 mt-4">
        <StepNumber n={n} />
        <h3 className="text-2xl leading-tight">{title}</h3>
      </div>
      <p className="mt-3 text-navy-900/80 max-w-[22rem]">{children}</p>
    </li>
  );
}

function PayPicture() {
  return (
    <div aria-hidden="true" className="w-full max-w-[290px]">
      <div className="flex justify-between text-[15px] font-semibold mb-2">
        <span>Paid to start</span>
        <span className="tnum">{CUSTOMER_FIRST_PAYMENT_PERCENT}%</span>
      </div>
      <div className="relative h-9 rounded-ctl bg-frost-200 overflow-hidden">
        <div className="absolute inset-y-0 left-0 bg-gold-500" style={{ width: `${CUSTOMER_FIRST_PAYMENT_PERCENT}%` }} />
        <div className="absolute inset-y-0 w-0.5 bg-navy-900" style={{ left: `${CUSTOMER_FIRST_PAYMENT_PERCENT}%` }} />
      </div>
      <div className="flex justify-between text-[15px] text-navy-900/75 mt-2">
        <span>Now</span>
        <span>The rest from your order page</span>
      </div>
    </div>
  );
}

function DeliveryPicture() {
  const stages = ["receipt", "factory", "truck", "check"];
  return (
    <div aria-hidden="true" className="w-full max-w-[300px]">
      <div className="relative flex justify-between">
        <span className="absolute top-1/2 left-5 right-5 h-1 -translate-y-1/2 bg-navy-900" />
        {stages.map((s, i) => (
          <span key={s} className={`relative w-14 h-14 rounded-full inline-flex items-center justify-center ${i === 3 ? "bg-gold-500 text-navy-900" : "bg-navy-900 text-white"}`}>
            <Icon name={s} size={26} />
          </span>
        ))}
      </div>
      <div className="flex justify-between text-[15px] text-navy-900/75 mt-2.5">
        <span>Placed</span>
        <span>Received</span>
      </div>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section className="bg-white">
      <div className="max-w-page mx-auto px-5 sm:px-6 py-14 lg:py-20">
        <h2 className="text-4xl lg:text-6xl leading-[0.95]">From our fridge to yours</h2>
        <ol className="mt-6 lg:mt-10 grid gap-x-12 gap-y-12 md:grid-cols-3">
          <Step n={1} title="Fill a crate" picture={<Crate size="35cl" name="Full Cream" bottles={12} className="w-full max-w-[250px]" />}>
            Start from a quarter pack and go up a quarter at a time. The crate shows you exactly how many bottles you're getting.
          </Step>
          <Step n={2} title={`Pay from ${CUSTOMER_FIRST_PAYMENT_PERCENT}%`} picture={<PayPicture />}>
            Pay online by card, bank transfer or USSD. Your first payment covers at least {CUSTOMER_FIRST_PAYMENT_PERCENT}%, and you pay the rest from your order page.
          </Step>
          <Step n={3} title="We bring it to you" picture={<DeliveryPicture />}>
            Your order arrives within {DELIVERY_WORKING_DAYS} working days. Follow it from production to your door, right on your order page.
          </Step>
        </ol>
      </div>
    </section>
  );
}
