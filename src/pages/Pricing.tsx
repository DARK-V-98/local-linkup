import AppShell from "@/components/layout/AppShell";
import { SL_DISTRICTS } from "@/data/catalog";
import { BOOSTS, PLANS } from "@/data/plans";
import { useCategories } from "@/hooks/useCategories";
import { formatPrice } from "@/lib/format";
import { usePageTitle } from "@/lib/usePageTitle";
import { Check, LockKeyhole, ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const TRUST = [
  { title: "Verified Pros", text: "Submit your documents to earn the badge, on any plan", Icon: ShieldCheck },
  { title: "Secure PayHere Payments", text: "Card details stay on the gateway's secure page", Icon: LockKeyhole },
  { title: "More Visibility", text: "Priority placement on the list and map", Icon: TrendingUp },
];
const field = "mt-1.5 h-11 w-full rounded-sm border border-slate-300 bg-white px-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary";

export default function Pricing() {
  usePageTitle("Provider Plans & Boosts");
  const { categories } = useCategories();
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("Colombo");
  const [boostId, setBoostId] = useState<string>("month");
  const boost = BOOSTS.find((b) => b.id === boostId) ?? BOOSTS[0];

  return (
    <AppShell fullBleed>
      <div className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto px-4 md:px-6 py-12">
          <header className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-green-800"><Zap size={14} />Provider growth &amp; promotion</span>
            <h1 className="mt-5 font-display text-4xl md:text-5xl font-semibold tracking-tight text-slate-900">Grow Your Business on Needlyy</h1>
            <p className="mt-3 text-base md:text-lg text-slate-600">Choose a Pro plan for priority ranking, or boost a listing by category and district.</p>
            <p className="mt-4 inline-block rounded-sm border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">Paid plans and boosts are launching soon. Register your interest and we'll contact you. No payment is taken today.</p>
          </header>

          <div className="mt-12 grid lg:grid-cols-3 gap-6 max-w-md lg:max-w-none mx-auto">
            {PLANS.map((plan) => {
              const pro = plan.id === "pro";
              return (
                <section key={plan.id} aria-label={plan.name} className={`relative flex flex-col rounded-xl bg-white p-6 ${pro ? "border-2 border-primary" : "border border-slate-200"}`}>
                  {pro && <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-green-700 px-4 py-1.5 text-xs font-semibold text-white">Recommended</span>}
                  {plan.id === "annual" && <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-blue-100 px-4 py-1.5 text-xs font-semibold text-blue-800">Save 2 months</span>}
                  <h2 className="font-display text-xl font-semibold text-slate-900">{plan.name}</h2>
                  <p className="mt-2 text-slate-600"><strong className="text-3xl font-semibold tracking-tight text-slate-900">Rs. {plan.price.toLocaleString()}</strong> / {plan.per}</p>
                  <p className="mt-1 min-h-5 text-sm text-slate-600">{plan.note}</p>
                  <ul className="mt-4 mb-8 border-t border-slate-200 pt-5 space-y-3">
                    {plan.features.map((f) => <li key={f} className="flex gap-3 text-sm text-slate-700"><Check size={17} className="text-primary shrink-0 mt-0.5" />{f}</li>)}
                  </ul>
                  {plan.price === 0
                    ? <Link to="/register/seller" className="mt-auto grid h-12 place-items-center rounded-sm border border-slate-300 text-sm font-semibold text-slate-900 hover:border-slate-500">Start free</Link>
                    : <Link to="/contact" state={{ message: `I'm interested in the ${plan.name} plan (${formatPrice(plan.price)} / ${plan.per}). Please let me know when it is available.` }} className={`mt-auto grid h-12 place-items-center rounded-sm text-sm font-semibold text-white ${pro ? "bg-primary hover:bg-green-700" : "bg-slate-900 hover:bg-slate-800"}`}>Register interest</Link>}
                </section>
              );
            })}
          </div>

          <section aria-labelledby="boost-heading" className="mt-10 rounded-xl border border-slate-200 bg-white p-6 grid lg:grid-cols-[1fr_1.5fr_auto] gap-6 lg:gap-8 items-center">
            <div>
              <h2 id="boost-heading" className="font-display text-xl font-semibold text-slate-900">One-Time Location &amp; Category Boost</h2>
              <p className="mt-2 text-sm text-slate-600">Reach customers where they are searching, with a higher position and a highlighted map pin.</p>
            </div>
            <div>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-sm font-medium text-slate-800">Category
                  <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Any category</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}</select>
                </label>
                <label className="text-sm font-medium text-slate-800">District
                  <select className={field} value={district} onChange={(e) => setDistrict(e.target.value)}>{SL_DISTRICTS.slice(1).map((d) => <option key={d}>{d}</option>)}</select>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {BOOSTS.map((b) => <button key={b.id} type="button" aria-pressed={boost.id === b.id} onClick={() => setBoostId(b.id)} className={`h-10 px-4 rounded-full border text-sm font-medium ${boost.id === b.id ? "border-primary bg-primary/10 text-green-800" : "border-slate-200 text-slate-700 hover:border-slate-400"}`}>{b.label} • Rs. {b.price.toLocaleString()}</button>)}
              </div>
            </div>
            <Link to="/contact" state={{ message: `I'm interested in a ${boost.label} boost (${formatPrice(boost.price)}) for ${category || "any category"} in ${district}. Please let me know when it is available.` }} className="grid h-12 px-6 place-items-center rounded-sm bg-secondary hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap">Register interest</Link>
          </section>
        </div>
      </div>
      <section aria-label="Why providers use Needlyy" className="max-w-[1240px] mx-auto px-4 md:px-6 py-8 grid md:grid-cols-3 gap-6">
        {TRUST.map(({ title, text, Icon }) => <div key={title} className="flex items-center gap-4"><Icon size={32} strokeWidth={1.5} className="text-primary shrink-0" /><div><h3 className="font-semibold text-slate-900">{title}</h3><p className="text-sm text-slate-600">{text}</p></div></div>)}
      </section>
    </AppShell>
  );
}
