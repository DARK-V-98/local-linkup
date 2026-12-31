import { useLang } from "@/lib/lang";
import { SL_DISTRICTS } from "@/data/catalog";
import { nearestDistrict } from "@/data/districts";
import { ChevronDown, LocateFixed, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

/** Keyword + district search. `hero` is the large homepage version, `bar` the compact one. */
export default function ServiceSearch({ variant = "bar", className = "" }: { variant?: "hero" | "bar"; className?: string }) {
  const { tr } = useLang();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const urlDistrict = params.get("district") ?? "All Districts";
  const [query, setQuery] = useState(urlQuery);
  const [district, setDistrict] = useState(urlDistrict);
  const [locating, setLocating] = useState(false);
  const hero = variant === "hero";

  useEffect(() => { setQuery(urlQuery); setDistrict(urlDistrict); }, [urlQuery, urlDistrict]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (query.trim()) next.set("q", query.trim());
    if (district !== "All Districts") next.set("district", district);
    navigate(`/browse?${next}`);
  };

  const detect = () => {
    if (!navigator.geolocation) { toast.error("Your browser can't share a location. Please choose a district."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const found = nearestDistrict(coords.latitude, coords.longitude);
        if (found) setDistrict(found); else toast.error("You seem to be outside Sri Lanka. Please choose a district.");
      },
      () => { setLocating(false); toast.error("Could not get your location. Please choose a district."); },
      { timeout: 10000 },
    );
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      className={`flex bg-white border border-slate-200 focus-within:border-primary/60 transition ${
        hero ? "flex-col sm:flex-row sm:items-center gap-1 p-1.5 rounded-xl shadow-lg shadow-slate-900/5" : "items-stretch h-10 rounded-sm overflow-hidden"
      } ${className}`}
    >
      <label className={`flex flex-1 items-center gap-2.5 min-w-0 px-3 ${hero ? "h-11" : ""}`}>
        <Search size={17} className="text-slate-500 shrink-0" />
        <input
          aria-label={tr("What do you need done?")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr(hero ? "What do you need done?" : "Search services")}
          className="w-full min-w-0 bg-transparent text-base sm:text-sm outline-none placeholder:text-slate-500"
        />
      </label>
      <div className={`flex items-center gap-1.5 min-w-0 px-3 border-slate-200 ${hero ? "h-11 border-t sm:border-t-0 sm:border-l" : "border-l"}`}>
        <MapPin size={17} className="text-slate-500 shrink-0" />
        <select
          aria-label={tr("District")}
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className={`appearance-none border-0 bg-transparent pr-5 text-base sm:text-sm text-slate-800 outline-none min-w-0 flex-1 cursor-pointer ${hero ? "" : "w-24 sm:w-28"}`}
        >
          {SL_DISTRICTS.map((d) => <option key={d} value={d}>{d === "All Districts" ? tr("All Sri Lanka") : d}</option>)}
        </select>
        <ChevronDown size={15} aria-hidden="true" className="-ml-5 shrink-0 pointer-events-none text-slate-500" />
        <button type="button" onClick={detect} disabled={locating} title={tr("Use my location")} aria-label={tr("Use my location")} className={`${hero ? "grid" : "hidden sm:grid"} place-items-center w-8 h-8 rounded-md text-slate-500 hover:text-primary disabled:animate-pulse shrink-0`}>
          <LocateFixed size={16} />
        </button>
      </div>
      <button type="submit" className={`inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold px-4 transition shrink-0 ${hero ? "h-11 rounded-sm" : ""}`}>
        {hero && <Search size={16} />}
        {hero ? tr("Search Services") : <><Search size={16} className="sm:hidden" /><span className="hidden sm:inline">{tr("Search")}</span></>}
      </button>
    </form>
  );
}
