import { Link } from "react-router-dom";
import nobsMark from "../assets/nobs-agent-mark.svg";
import { useAuth } from "../context/AuthContext";
import { homeFor } from "../utils/orderRules";
import { Logo } from "./ui/Brand";
import Icon from "./ui/Icon";

// "Built by NOBS Agent" credit badge — colors and copy are the studio's
// own brand snippet, kept exactly as supplied. The mark is a small SVG
// that Vite inlines as a data URI at build time (it's under the inline
// size limit), so nothing is fetched from another site to render it.
function NobsAgentBadge() {
  return (
    <a
      href="https://nobs-agent.vercel.app"
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "8px 14px",
        borderRadius: "999px",
        background: "#0b0d12",
        textDecoration: "none",
        fontSize: "13px",
        lineHeight: 1,
      }}
    >
      <img src={nobsMark} alt="" width="16" height="16" style={{ display: "block" }} />
      <span style={{ color: "#8b93a3" }}>Built by</span>
      <span style={{ color: "#e4b343", fontWeight: 600 }}>NOBS Agent</span>
    </a>
  );
}

const linkCls = "inline-block min-w-[44px] py-2.5 lg:py-1.5 text-white/85 hover:text-gold-500 transition-colors";

function Column({ title, children, className = "" }) {
  return (
    <div className={className}>
      <h2 className="text-lg text-white mb-2">{title}</h2>
      <ul className="text-base">{children}</ul>
    </div>
  );
}

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="no-print mt-auto bg-navy-900 text-white">
      <div className="shelf-lip" aria-hidden="true" />
      <div className="max-w-page mx-auto px-5 sm:px-6 pt-12 pb-10 grid grid-cols-2 gap-x-5 gap-y-9 lg:gap-10 lg:grid-cols-[1.5fr_1fr_1fr_1.5fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo onDark size={52} />
          <p className="mt-4 text-white/85 max-w-[17rem]">Vanilla yoghurt made in Kaduna, delivered by the pack across Nigeria.</p>
        </div>

        <Column title="Shop">
          <li><Link to="/catalog" className={linkCls}>All yoghurt</Link></li>
          <li><Link to="/about" className={linkCls}>About Lumine</Link></li>
          <li><Link to="/#faqs" className={linkCls}>Questions</Link></li>
          <li><Link to="/contact" className={linkCls}>Contact</Link></li>
        </Column>

        {user ? (
          <Column title="Your account">
            <li><Link to={homeFor(user)} className={linkCls}>{user.role === "customer" ? "My orders" : "Dashboard"}</Link></li>
            <li><Link to="/profile" className={linkCls}>Account details</Link></li>
            <li><Link to="/cart" className={linkCls}>Cart</Link></li>
          </Column>
        ) : (
          <Column title="Work with us">
            <li><Link to="/register?role=customer" className={linkCls}>Open an account</Link></li>
            <li><Link to="/register?role=distributor" className={linkCls}>Become a distributor</Link></li>
            <li><Link to="/register?role=sales_rep" className={linkCls}>Become a sales rep</Link></li>
            <li><Link to="/login" className={linkCls}>Sign in</Link></li>
          </Column>
        )}

        <Column title="Reach us" className="col-span-2 lg:col-span-1">
          <li className="flex gap-2.5 py-2.5 lg:py-1.5 text-white/85">
            <Icon name="map-pin" size={20} className="mt-0.5 text-gold-500" />
            <span>Eq, 15 Bida Road by Abeokuta Street, Kaduna North, Kaduna</span>
          </li>
          <li className="flex gap-2.5 items-center">
            <Icon name="phone" size={20} className="text-gold-500" />
            <a href="tel:+2347031102978" className={`${linkCls} tnum`}>+234 703 110 2978</a>
          </li>
          <li className="flex gap-2.5 items-center">
            <Icon name="phone" size={20} className="text-gold-500" />
            <a href="tel:+2348060774734" className={`${linkCls} tnum`}>+234 806 077 4734</a>
          </li>
          <li className="flex gap-2.5 items-center">
            <Icon name="envelope-simple" size={20} className="text-gold-500" />
            <a href="mailto:bonchrissupport@gmail.com" className={`${linkCls} break-all`}>bonchrissupport@gmail.com</a>
          </li>
        </Column>
      </div>

      <div className="border-t border-white/15">
        <div className="max-w-page mx-auto px-5 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/80 text-center sm:text-left">
          <p>© {new Date().getFullYear()} Lumine, a Bonchris Industry Nig. Ltd brand. All rights reserved.</p>
          <NobsAgentBadge />
        </div>
      </div>
      <div aria-hidden="true" style={{ height: "var(--tabbar)" }} className="bg-navy-900" />
    </footer>
  );
}
