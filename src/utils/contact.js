import { localPhone } from "./phone";

// "0803 000 0015" -> "2348030000015", the form WhatsApp links need. Null when
// the number isn't one WhatsApp could reach.
export function whatsappNumber(phone) {
  const n = localPhone(phone);
  if (/^0[789][01]\d{8}$/.test(n)) return `234${n.slice(1)}`;
  if (/^\+\d{9,15}$/.test(n)) return n.slice(1);
  return null;
}

// Whether an email could arrive at all: "name@gmail" is missing its end.
export const canEmail = (email) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email || "");

const firstName = (name) => String(name || "").trim().split(/\s+/)[0];

// How a message from one of us to a customer starts.
export function hello(customer, sender) {
  const me = firstName(sender.full_name);
  return `Hello ${firstName(customer.full_name)}, this is ${/^lumine$/i.test(me) ? me : `${me} from Lumine`}.`;
}

// Opens WhatsApp with the message already typed. Nothing is sent until the
// person presses send themselves. Leave `phone` out to let them pick who.
export function whatsappLink(phone, text) {
  const to = phone ? whatsappNumber(phone) : "";
  if (to === null) return null;
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}
