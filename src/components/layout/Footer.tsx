import { useLang } from "@/lib/lang";
import BrandMark from "@/components/BrandMark";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { Link } from "react-router-dom";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Services", links: [
    ["Home Services", "/browse?category=Home%20Services"],
    ["Technology", "/browse?category=Technology"],
    ["Emergency Help", "/emergency"],
    ["Hotel Reservations", "/hotels"],
    ["Overseas Care", "/overseas"],
    ["Live Feed", "/feed"],
    ["Post a Task", "/post-request"],
  ] },
  { title: "For Providers", links: [
    ["Become a Provider", "/register/seller"],
    ["Provider Dashboard", "/dashboard/seller"],
    ["Plans & Boosts", "/pricing"],
    ["Verification", "/dashboard/seller/verification"],
  ] },
  { title: "For Business", links: [
    ["Register a Business", "/register/seller?business=general"],
    ["List Your Hotel", "/register/seller?business=hotel"],
  ] },
  { title: "Company", links: [
    ["About Us", "/about"],
    ["How It Works", "/#how-it-works"],
  ] },
  { title: "Resources", links: [
    ["Payment & Security", "/payment-security"],
    ["Service Delivery", "/service-delivery"],
  ] },
];

/** Links are set in Admin → Settings. A network without a link is not shown. */
const SOCIALS = [
  { icon: "facebook-f", label: "Facebook", key: "facebookUrl" },
  { icon: "instagram", label: "Instagram", key: "instagramUrl" },
  { icon: "x-twitter", label: "X", key: "xUrl" },
  { icon: "linkedin-in", label: "LinkedIn", key: "linkedinUrl" },
] as const;

export default function Footer() {
  const { tr } = useLang();
  const settings = usePlatformSettings();
  const { siteName } = settings;
  const socials = SOCIALS.filter((s) => settings[s.key].startsWith("https://"));
  return (
    <footer className="bg-white border-t border-slate-200 pb-[72px] lg:pb-0">
      <div className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto px-4 md:px-6 py-8 flex flex-wrap items-center justify-between gap-5">
          <Link to="/" className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-slate-900"><BrandMark size={38} />{siteName}</Link>
          <div className="flex flex-wrap gap-3">
            <Link to="/register/seller" className="inline-flex items-center h-11 px-5 rounded-sm bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition">{tr("Become a Provider")}</Link>
            <Link to="/post-request" className="inline-flex items-center h-11 px-5 rounded-sm bg-secondary hover:bg-blue-700 text-white text-sm font-semibold transition">{tr("Post a Task")}</Link>
          </div>
        </div>
      </div>

      <div className="max-w-[1240px] mx-auto px-4 md:px-6">
        <div className="py-12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-10">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="mb-3 text-base font-semibold text-slate-900">{tr(col.title)}</h2>
              <ul>
                {col.links.map(([label, to]) => <li key={label}><Link to={to} className="block py-2 text-sm text-slate-600 hover:text-primary transition">{tr(label)}</Link></li>)}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="mb-3 text-base font-semibold text-slate-900">{tr("Contact")}</h2>
            <Link to="/contact" className="block py-2 text-sm text-slate-600 hover:text-primary transition">{tr("Contact Us")}</Link>
            <div className="flex flex-wrap gap-2 mt-4">
              {socials.map((s) => (
                <a key={s.icon} href={settings[s.key]} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid place-items-center w-9 h-9 rounded-full border border-slate-200 text-green-700 hover:border-primary transition">
                  <i className={`fab fa-${s.icon} text-sm`} />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 py-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
          <span>© {new Date().getFullYear()} {siteName}. {tr("All rights reserved.")}</span>
          <nav aria-label="Legal" className="flex flex-wrap gap-y-2 divide-x divide-slate-200 text-secondary">
            <Link to="/terms" className="pr-4 hover:underline">{tr("Terms and Conditions")}</Link>
            <Link to="/privacy" className="px-4 hover:underline">{tr("Privacy Policy")}</Link>
            <Link to="/refund-policy" className="pl-4 hover:underline">{tr("Refund Policy")}</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
