import { useLang } from "@/lib/lang";
import type { ServiceListing } from "@/data/catalog";
import { DISTRICT_COORDS } from "@/data/districts";
import { formatPrice } from "@/lib/format";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const SRI_LANKA: L.LatLngBoundsExpression = [[5.85, 79.5], [9.9, 82]];

/** Text goes in through textContent, so seller-written titles can't inject markup. */
function el(tag: string, className: string, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/** Real map with one pin per district that has matching services. */
export default function ServiceMap({ services, onSearchArea }: { services: ServiceListing[]; onSearchArea: (districts: string[]) => void }) {
  const { tr } = useLang();
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    if (!boxRef.current) return;
    const map = L.map(boxRef.current, { scrollWheelZoom: false, zoomSnap: 0.5 }).fitBounds(SRI_LANKA);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    pinsRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(boxRef.current);
    return () => { observer.disconnect(); map.remove(); mapRef.current = null; };
  }, []);

  // Re-drawing pins closes an open popup, so only do it when the results really change.
  const signature = services.map((s) => `${s.id}:${s.price}:${s.rating}`).join("|");
  useEffect(() => {
    const pins = pinsRef.current;
    if (!pins) return;
    pins.clearLayers();
    const byDistrict = new Map<string, ServiceListing[]>();
    for (const s of services) if (DISTRICT_COORDS[s.district]) byDistrict.set(s.district, [...(byDistrict.get(s.district) ?? []), s]);

    byDistrict.forEach((list, district) => {
      const label = `${district} • ${list.length}`;
      const pin = el("div", "map-pin");
      pin.append(el("span", "map-pin-dot"), el("span", "map-pin-label", label));

      const popup = el("div", "map-popup");
      popup.append(el("p", "map-popup-title", `${list.length} ${list.length === 1 ? "service" : "services"} in ${district}`));
      list.slice(0, 3).forEach((s) => {
        const link = el("a", "map-popup-item") as HTMLAnchorElement;
        link.href = `/service/${encodeURIComponent(s.id)}`;
        link.append(el("strong", "", s.title), el("span", "", `${s.seller} • ${formatPrice(s.price)}`));
        link.addEventListener("click", (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          navigateRef.current(`/service/${encodeURIComponent(s.id)}`);
        });
        popup.append(link);
      });

      L.marker(DISTRICT_COORDS[district], { icon: L.divIcon({ html: pin, className: "", iconSize: [0, 0] }), title: label, alt: label })
        .bindPopup(popup, { offset: [0, -26], minWidth: 200 })
        .addTo(pins);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const searchArea = () => {
    const bounds = mapRef.current?.getBounds();
    if (bounds) onSearchArea(Object.keys(DISTRICT_COORDS).filter((d) => bounds.contains(DISTRICT_COORDS[d])));
  };

  return (
    <div className="relative isolate h-full w-full bg-slate-100">
      <div ref={boxRef} className="h-full w-full" aria-label="Map of services by district" />
      <button type="button" onClick={searchArea} className="absolute z-[1000] top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white border border-slate-200 shadow-md text-sm font-semibold text-slate-800 hover:text-primary whitespace-nowrap">
        <Search size={16} /> {tr("Search this area")}
      </button>
      <p className="absolute z-[1000] bottom-6 left-3 rounded-md bg-white/95 px-2.5 py-1.5 text-xs text-slate-600">{tr("Pins show districts, not exact addresses")}</p>
    </div>
  );
}
