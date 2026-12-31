import { useLang } from "@/lib/lang";
import AppShell from "@/components/layout/AppShell";
import ServiceImage from "@/components/ServiceImage";
import ServiceSearch from "@/components/ServiceSearch";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Switch } from "@/components/ui/switch";
import type { ServiceListing } from "@/data/catalog";
import { useCategories } from "@/hooks/useCategories";
import { useSaved } from "@/hooks/useSaved";
import { useServices } from "@/hooks/useServices";
import { formatPrice } from "@/lib/format";
import { usePageTitle } from "@/lib/usePageTitle";
import { BadgeCheck, Heart, SlidersHorizontal, Star, X } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const ServiceMap = lazy(() => import("@/components/ServiceMap"));

const ITEMS_PER_PAGE = 10;
const MAX_PRICE = 200000;
const SERVICE_TYPES = ["All Types", "Fixed Price", "Hourly Service", "Booking Service", "Local Service", "Online Service"];
const SORT_OPTIONS = [
  { value: "relevant", label: "Most relevant" },
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
];
const field = "h-11 w-full rounded-sm border border-slate-200 bg-white px-3 text-base sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary";
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "-");

export default function Browse() {
  const { lang, tr } = useLang();
  usePageTitle("Browse Services", "Search and filter local professionals across Sri Lanka. Find the right service for you.");
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const category = params.get("category") ?? "all";
  const district = params.get("district") ?? "All Districts";

  const { categories } = useCategories({ withCounts: true });
  const { services, loading, error } = useServices();
  const { savedIds, toggle } = useSaved();
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [serviceType, setServiceType] = useState("All Types");
  const [minRating, setMinRating] = useState(0);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
  const [sortBy, setSortBy] = useState("relevant");
  const [area, setArea] = useState<string[] | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showMap, setShowMap] = useState(() => window.innerWidth >= 1024);
  const [page, setPage] = useState(1);

  useEffect(() => { setPage(1); }, [search, category, district, verifiedOnly, serviceType, minRating, maxPrice, sortBy, area]);
  useEffect(() => { setArea(null); }, [district]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next);
  };

  const clearAll = () => {
    setVerifiedOnly(false); setServiceType("All Types"); setMinRating(0); setMaxPrice(MAX_PRICE); setSortBy("relevant"); setArea(null);
    setParams({});
  };

  const q = search.toLowerCase();
  // The map keeps showing every match, so "Search this area" only narrows the list.
  const matching = services
    .filter((s) =>
      (!q || [s.title, s.seller, s.category, ...(s.tags ?? [])].some((text) => text.toLowerCase().includes(q))) &&
      (category === "all" || s.category.toLowerCase().includes(category.toLowerCase())) &&
      (district === "All Districts" || s.district === district) &&
      (!verifiedOnly || s.sellerVerified) &&
      (serviceType === "All Types" || s.type === serviceType) &&
      s.rating >= minRating &&
      (maxPrice >= MAX_PRICE || s.price <= maxPrice))
    .sort((a, b) => {
      if (sortBy === "newest") return b.postedAt.getTime() - a.postedAt.getTime();
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "rating") return b.rating - a.rating;
      return b.reviews - a.reviews;
    });
  const filtered = area ? matching.filter((s) => area.includes(s.district)) : matching;

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const panelFilters = [category !== "all", serviceType !== "All Types", minRating > 0, maxPrice < MAX_PRICE].filter(Boolean).length;
  const anyFilter = panelFilters > 0 || verifiedOnly || sortBy !== "relevant" || !!search || district !== "All Districts" || !!area;

  const subject = category !== "all" ? `${category} ` : "";
  const place = area ? "in this area" : district === "Online" ? "online" : `in ${district === "All Districts" ? "Sri Lanka" : district}`;
  const title = loading ? tr("Finding services…") : lang !== "en" ? [tr("{n} services found", { n: filtered.length }), category !== "all" && category, district !== "All Districts" && district].filter(Boolean).join(" · ") : `${filtered.length} ${subject}${filtered.length === 1 ? "service" : "services"} ${place}`;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-2 h-10 px-4 rounded-full border text-sm font-medium whitespace-nowrap transition ${active ? "border-primary bg-primary/10 text-green-800" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`;

  return (
    <AppShell fullBleed>
      <div className="border-b border-slate-200 bg-white px-4 md:px-6 py-4">
        <ServiceSearch className="xl:hidden mb-4" />
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link to="/" className="hover:text-primary">{tr("Home")}</Link><span className="mx-2">/</span>{tr("Browse Services")}</nav>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-slate-900 min-w-0 break-words" aria-live="polite">
            {title}{search && <span className="font-normal text-slate-500"> for “{search}”</span>}
          </h1>
          <label className="flex items-center gap-3 text-sm font-medium text-slate-800 min-h-11">{tr("List & Map")}<Switch checked={showMap} onCheckedChange={setShowMap} aria-label="Show map" /></label>
        </div>
      </div>

      <div className={`bg-slate-50 ${showMap ? "lg:grid lg:grid-cols-2" : ""}`}>
        {showMap && (
          <div className="h-[320px] lg:h-[calc(100vh-68px)] lg:sticky lg:top-[68px] lg:order-2">
            <Suspense fallback={<div className="h-full bg-slate-100 animate-pulse" />}>
              <ServiceMap services={matching} onSearchArea={setArea} />
            </Suspense>
          </div>
        )}

        <div className={`min-w-0 px-4 md:px-6 py-5 ${showMap ? "" : "max-w-[1000px] mx-auto"}`}>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(!anyFilter)} onClick={clearAll}>{tr("All")}</button>
            <button type="button" aria-pressed={verifiedOnly} className={chip(verifiedOnly)} onClick={() => setVerifiedOnly((v) => !v)}><BadgeCheck size={16} className="text-primary" />{tr("Verified Only")}</button>
            <button type="button" aria-pressed={sortBy === "rating"} className={chip(sortBy === "rating")} onClick={() => setSortBy(sortBy === "rating" ? "relevant" : "rating")}><Star size={15} className="text-amber-500" fill="currentColor" />{tr("Top Rated")}</button>
            <button type="button" aria-pressed={sortBy === "price_asc"} className={chip(sortBy === "price_asc")} onClick={() => setSortBy(sortBy === "price_asc" ? "relevant" : "price_asc")}>{tr("Lowest Price")}</button>
            <button type="button" aria-expanded={showFilters} className={chip(showFilters || panelFilters > 0)} onClick={() => setShowFilters((v) => !v)}><SlidersHorizontal size={15} />{tr("Filters")}{panelFilters > 0 && ` (${panelFilters})`}</button>
            {area && <button type="button" className={chip(true)} onClick={() => setArea(null)}>{tr("Map area")}<X size={15} /></button>}
          </div>

          {showFilters && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 grid sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700 space-y-1.5"><span className="block">{tr("Category")}</span>
                <select className={field} value={category} onChange={(e) => setParam("category", e.target.value === "all" ? null : e.target.value)}>
                  <option value="all">{tr("All categories")}</option>
                  {category !== "all" && !categories.some((c) => c.name === category) && <option value={category}>{category}</option>}
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name} ({c.serviceCount ?? 0})</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700 space-y-1.5"><span className="block">{tr("Service type")}</span>
                <select className={field} value={serviceType} onChange={(e) => setServiceType(e.target.value)}>{SERVICE_TYPES.map((t) => <option key={t} value={t}>{tr(t)}</option>)}</select>
              </label>
              <label className="text-sm font-medium text-slate-700 space-y-1.5"><span className="block">{tr("Minimum rating")}</span>
                <select className={field} value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>{[0, 3.5, 4, 4.5, 5].map((r) => <option key={r} value={r}>{r ? tr("{n} and up", { n: r }) : tr("Any rating")}</option>)}</select>
              </label>
              <label className="text-sm font-medium text-slate-700 space-y-1.5"><span className="block">{tr("Sort by")}</span>
                <select className={field} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>{SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}</select>
              </label>
              <label className="sm:col-span-2 text-sm font-medium text-slate-700"><span className="block">{tr("Maximum price")}: {maxPrice >= MAX_PRICE ? tr("Any") : formatPrice(maxPrice)}</span>
                <input type="range" min={1000} max={MAX_PRICE} step={1000} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full h-8 accent-primary" />
              </label>
              <button type="button" onClick={clearAll} className="sm:col-span-2 h-11 rounded-sm border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50">{tr("Clear all filters")}</button>
            </div>
          )}

          {error && <div role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{tr("Services could not be loaded.")} {error}</div>}

          <div className="mt-5 space-y-4">
            {loading && Array.from({ length: 4 }, (_, i) => <div key={i} className="h-36 rounded-xl bg-slate-200/60 animate-pulse" />)}
            {!loading && paginated.map((s) => (
              <ServiceRow key={s.id} service={s} saved={savedIds.has(s.id)} onSave={() => void toggle(s.id).catch(() => toast.error("Could not save the service."))} />
            ))}
          </div>

          {!loading && !error && filtered.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
              <h2 className="text-lg font-semibold text-slate-900">{tr(services.length === 0 ? "No services listed yet" : "No services match your search")}</h2>
              <p className="mt-1 text-sm text-slate-600">{tr(services.length === 0 ? "Register as a provider and publish the first one." : "Try fewer filters, or post a task and let providers come to you.")}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {services.length > 0 && <button type="button" onClick={clearAll} className="h-11 px-5 rounded-sm border border-slate-300 bg-white text-sm font-semibold">{tr("Clear all filters")}</button>}
                <Link to={services.length ? "/post-request" : "/register/seller"} className="inline-flex items-center h-11 px-5 rounded-sm bg-primary text-white text-sm font-semibold hover:bg-green-700">{tr(services.length ? "Post a Task" : "Become a Provider")}</Link>
              </div>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-center gap-4 mt-8 text-sm">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="h-11 px-4 rounded-sm border border-slate-300 bg-white font-semibold disabled:opacity-40">{tr("Previous")}</button>
              <span className="text-slate-600">{tr("Page {n} of {total}", { n: page, total: totalPages })}</span>
              <button type="button" disabled={page === totalPages} onClick={() => setPage(page + 1)} className="h-11 px-4 rounded-sm border border-slate-300 bg-white font-semibold disabled:opacity-40">{tr("Next")}</button>
            </nav>
          )}
        </div>
      </div>
      <WhatsAppButton />
    </AppShell>
  );
}

function ServiceRow({ service: s, saved, onSave }: { service: ServiceListing; saved: boolean; onSave: () => void }) {
  const { tr } = useLang();
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 flex gap-4">
      <Link to={`/service/${s.id}`} tabIndex={-1} aria-hidden="true" className="browse-thumb w-20 h-20 sm:w-28 sm:h-28 rounded-sm overflow-hidden bg-slate-50 shrink-0"><ServiceImage imageUrl={s.imageUrl} category={s.category} /></Link>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold text-lg leading-snug text-slate-900 min-w-0 break-words"><Link to={`/service/${s.id}`} className="hover:text-primary">{s.title}</Link></h2>
          <button type="button" onClick={onSave} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save service"} className={`grid place-items-center w-9 h-9 -mt-1 -mr-1 shrink-0 ${saved ? "text-rose-500" : "text-slate-400 hover:text-rose-500"}`}><Heart size={18} fill={saved ? "currentColor" : "none"} /></button>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
          <span className="break-words min-w-0">{s.seller}</span>
          {s.sellerVerified && <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-green-800"><BadgeCheck size={13} />{tr("Verified Pro")}</span>}
          <span className="inline-flex items-center gap-1"><Star size={14} className="text-amber-500" fill="currentColor" />{s.reviews ? <><strong className="text-slate-900">{s.rating.toFixed(1)}</strong>({s.reviews} {s.reviews === 1 ? "review" : "reviews"})</> : tr("New")}</span>
        </p>
        <p className="mt-1 text-sm text-slate-600">{s.category} • {s.district}</p>
        {!!s.tags?.length && <p className="mt-1 text-sm text-slate-600 line-clamp-1">Services: {s.tags.join(", ")}</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600"><strong className="text-base text-slate-900">{formatPrice(s.price)}</strong> • <span className="text-green-700">{tr(s.type)}</span></p>
          <div className="flex gap-2">
            <Link to={`/vendor/${slug(s.seller)}`} className="inline-flex items-center h-10 px-3 sm:px-3.5 whitespace-nowrap rounded-sm border border-slate-300 text-sm font-semibold text-slate-800 hover:border-slate-500">{tr("View Profile")}</Link>
            <Link to={`/service/${s.id}`} className="inline-flex items-center h-10 px-3 sm:px-3.5 whitespace-nowrap rounded-sm bg-primary text-white text-sm font-semibold hover:bg-green-700">{tr("Book Now")}</Link>
          </div>
        </div>
      </div>
    </article>
  );
}
