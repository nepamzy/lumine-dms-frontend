import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer, ZoomControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getMapLocations } from "../../api/map";
import { CUSTOMER_TYPES } from "../../data/customerTypes";
import useLoad from "../../hooks/useLoad";
import { EmptyState, SectionTitle } from "../../components/ui";
import { ICON_PATHS } from "../../components/ui/iconPaths";
import Icon from "../../components/ui/Icon";
import Loaded from "../../components/dash/Loaded";
import { personLink } from "../../components/admin/book";

// Colour and picture both say who a pin is, so nobody has to tell them apart
// by colour alone.
const GROUPS = [
  { key: "distributors", label: "Distributors", icon: "storefront-fill", color: "#0A2357", glyph: "#FFFFFF", tab: "distributors", id: "distributorId" },
  { key: "salesReps", label: "Sales reps", icon: "identification-badge", color: "#F0AD0A", glyph: "#05143A", tab: "salesreps", id: "distributorId" },
  { key: "customers", label: "Customers", icon: "user", color: "#17703A", glyph: "#FFFFFF", tab: "customers", id: "userId" },
];
const NIGERIA = [9.082, 8.6753];

const pin = ({ color, glyph, icon }, shift = 0) =>
  L.divIcon({
    className: "",
    html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg"><path d="M16 1C7.7 1 1 7.7 1 16c0 11 15 25 15 25s15-14 15-25C31 7.700 24.300 1 16 1z" fill="${color}" stroke="#fff" stroke-width="2"/><g transform="translate(7.500 7.500) scale(0.0664)" fill="${glyph}"><path d="${ICON_PATHS[icon]}"/></g></svg>`,
    iconSize: [32, 42],
    iconAnchor: [16 - shift, 41],
    popupAnchor: [shift, -38],
  });

function ago(date) {
  const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} ${mins === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function note(group, p) {
  if (group.key === "customers") {
    const kind = CUSTOMER_TYPES.find((t) => t.value === p.customerType)?.label || "Customer";
    return p.assignedDistributorId ? kind : `${kind}, no sales rep yet`;
  }
  const waiting = p.approvalStatus === "approved" ? "" : p.approvalStatus === "pending" ? ", waiting for approval" : ", not active";
  if (group.key === "distributors") return `Distributor${waiting}`;
  return `Sales rep${waiting}. ${p.locationSource === "delivery_ping" ? `Last seen on a delivery ${ago(p.lastSeenAt)}` : "This is where they signed up"}`;
}

export default function AdminMap({ book }) {
  const load = useLoad(getMapLocations);
  return (
    <section>
      <SectionTitle title="Map">Where people were when they signed up or last delivered.</SectionTitle>
      <Loaded
        from={load}
        rows={1}
        rowClass="h-[60vh]"
        isEmpty={(d) => GROUPS.every((g) => d[g.key].length === 0)}
        empty={<EmptyState icon="map-trifold" title="No places to show yet">When people sign up and let Lumine use their location, they show here.</EmptyState>}
      >
        {(places) => <Pins places={places} book={book} />}
      </Loaded>
    </section>
  );
}

function Pins({ places, book }) {
  const [show, setShow] = useState(() => Object.fromEntries(GROUPS.map((g) => [g.key, true])));
  const points = useMemo(() => GROUPS.flatMap((g) => places[g.key].map((p) => [p.latitude, p.longitude])), [places]);
  // People at the very same spot would hide each other, so their pins stand
  // side by side.
  const pins = useMemo(() => {
    const all = GROUPS.filter((g) => show[g.key]).flatMap((g) => places[g.key].map((p) => ({ g, p, spot: `${p.latitude.toFixed(4)},${p.longitude.toFixed(4)}` })));
    const total = {};
    all.forEach((x) => (total[x.spot] = (total[x.spot] || 0) + 1));
    const seen = {};
    return all.map((x) => {
      const i = (seen[x.spot] = (seen[x.spot] ?? -1) + 1);
      return { ...x, icon: pin(x.g, (i - (total[x.spot] - 1) / 2) * 30) };
    });
  }, [places, show]);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Who to show on the map">
        {GROUPS.map((g) => {
          const on = show[g.key];
          return (
            <button key={g.key} type="button" aria-pressed={on} onClick={() => setShow((s) => ({ ...s, [g.key]: !on }))}
              className={`inline-flex items-center gap-2 rounded-full pl-2 pr-4 min-h-[44px] text-[15px] font-semibold border transition-colors ${on ? "bg-white border-navy-900" : "bg-frost-100 border-transparent text-navy-900/70"}`}>
              <span className="w-7 h-7 rounded-full inline-flex items-center justify-center" style={{ background: on ? g.color : "#BDD2EA", color: on ? g.glyph : "#0A2357" }}><Icon name={g.icon} size={17} /></span>
              {g.label} ({places[g.key].length})
            </button>
          );
        })}
      </div>
      {/* isolate: the map's own layers must never cover the menu or a pop-up */}
      <div className="rounded-card overflow-hidden border border-frost-300 isolate h-[62vh] min-h-[340px]">
        <MapContainer
          center={NIGERIA}
          zoom={6}
          {...(points.length > 1 ? { bounds: L.latLngBounds(points), boundsOptions: { padding: [44, 44], maxZoom: 12 } } : points.length === 1 ? { center: points[0], zoom: 11 } : {})}
          dragging={!L.Browser.mobile}
          zoomControl={false}
          style={{ height: "100%", width: "100%", fontFamily: "inherit", fontSize: 15 }}
        >
          <ZoomControl position="bottomright" />
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {pins.map(({ g, p, icon }) => {
            const phone = book.get(p.userId)?.phone;
            return (
              <Marker key={`${g.key}-${p.userId}`} position={[p.latitude, p.longitude]} icon={icon} title={p.name} alt={`${p.name}, ${g.label}`}>
                <Popup minWidth={220}>
                  <div className="text-navy-900 text-[15px] leading-snug">
                    <strong className="block text-base">{p.name}</strong>
                    {p.contactName && p.contactName !== p.name && <span className="block">{p.contactName}</span>}
                    <span className="block text-navy-900/75">{[p.deliveryAddress, p.localGovernment, p.state].filter(Boolean).join(", ")}</span>
                    <span className="block text-navy-900/75 mt-1">{note(g, p)}</span>
                    {phone && <a href={`tel:${phone}`} className="inline-flex items-center gap-1.5 font-bold mt-2 !text-navy-700"><Icon name="phone" size={17} /> {phone}</a>}
                    <Link to={personLink(g.tab, p[g.id])} state={{ inside: true }} className="block font-bold mt-2 !text-navy-700 underline underline-offset-4">Open their page</Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
      {L.Browser.mobile && <p className="mt-2 text-sm text-navy-900/70">Use two fingers to move the map.</p>}
    </>
  );
}
