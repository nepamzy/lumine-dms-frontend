import { whatsappLink } from "../../utils/contact";
import { Button } from "../ui";

export default function ContactButtons({ phone, email, className = "" }) {
  const chat = whatsappLink(phone || "", "");
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {phone && <Button size="sm" variant="outline" icon="phone" href={`tel:${phone}`} className="!min-h-[44px]">{phone}</Button>}
      {phone && chat && <Button size="sm" variant="outline" icon="whatsapp-logo" href={chat.split("?")[0]} target="_blank" rel="noreferrer" className="!min-h-[44px]">WhatsApp</Button>}
      {email && <Button size="sm" variant="outline" icon="envelope-simple" href={`mailto:${email}`} className="!min-h-[44px]">Email</Button>}
    </div>
  );
}
