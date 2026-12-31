import { useLang } from "@/lib/lang";
import AppShell from "@/components/layout/AppShell";
import ServiceSearch from "@/components/ServiceSearch";
import { usePageTitle } from "@/lib/usePageTitle";
import { Building2, Headphones, House, Laptop, LockKeyhole, ShieldCheck, Siren } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

const POPULAR = ["AC Repair", "Cleaning", "Plumbing", "Electrician", "Tutor", "Web Design"];

const CATEGORIES = [
  { title: "Daily Services", text: "Cleaning, maintenance and repairs for your home", to: "/browse?category=Home%20Services", Icon: House },
  { title: "Professional Services", text: "Web, app and software specialists", to: "/browse?category=Technology", Icon: Laptop },
  { title: "Emergency Services", text: "Urgent help from approved local providers", to: "/emergency", Icon: Siren },
  { title: "Hotel Reservations", text: "Rooms and stays across Sri Lanka", to: "/hotels", Icon: Building2 },
];

const STEPS = [
  { title: "Post or Book", text: "Describe your task, or choose a service and send a booking request." },
  { title: "Secure Payment via PayHere", text: "Online payments are held until you confirm that the job is complete." },
  { title: "Confirm Completion", text: "Review the work, approve it, and leave feedback for your provider." },
];

const TRUST = [
  { title: "Verified Pros", text: "Look for the badge: our team has reviewed their documents", Icon: ShieldCheck },
  { title: "Protected Payments", text: "Card details stay on the gateway's secure page", Icon: LockKeyhole },
  { title: "Local Support", text: "Here to help you in Sri Lanka", Icon: Headphones },
];

const wrap = "max-w-[1240px] mx-auto px-4 md:px-6";
const heading = "font-display text-2xl md:text-[28px] font-semibold tracking-tight text-slate-900";

export default function Index() {
  const { lang, tr } = useLang();
  usePageTitle("Find Trusted Service Providers in Sri Lanka");
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <AppShell fullBleed contentClassName="!bg-white">
      <section className="bg-slate-50 border-b border-slate-200">
        <div className={`${wrap} py-10 md:py-14 grid lg:grid-cols-[1.75fr_1fr] gap-8 lg:gap-12 items-center`}>
          <div className="min-w-0">
            <h1 className={`font-display ${lang === "en" ? "text-4xl md:text-[54px]" : "text-[30px] md:text-[44px]"} leading-[1.2] font-semibold tracking-tight text-slate-900`}>
              {tr("Find Trusted Service Providers")} <span className="text-primary">{tr("in Sri Lanka")}</span>
            </h1>
            <p className="mt-4 text-base md:text-lg text-slate-600">{tr("From home repairs to hotel bookings, find local pros for any task.")}</p>
            <ServiceSearch variant="hero" className="mt-7" />
            <div className="mt-4 flex flex-wrap gap-2">
              {POPULAR.map((term) => (
                <Link key={term} to={`/browse?q=${encodeURIComponent(term)}`} className="inline-flex items-center h-9 px-4 rounded-full border border-slate-200 bg-white text-sm text-slate-700 hover:border-primary hover:text-primary transition">{tr(term)}</Link>
              ))}
            </div>
          </div>
          <img src="/images/hero-local-desktop.webp" loading="lazy" alt="Illustration of two Sri Lankan service professionals" width="1080" height="720" className="hidden lg:block w-full aspect-[1.1] object-cover rounded-2xl" />
        </div>
      </section>

      <section className={`${wrap} py-12`} aria-labelledby="categories-heading">
        <h2 id="categories-heading" className={heading}>{tr("Popular Service Categories")}</h2>
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {CATEGORIES.map(({ title, text, to, Icon }) => (
            <Link key={title} to={to} className="group rounded-xl border border-slate-200 bg-white p-4 md:p-5 hover:border-primary transition">
              <Icon size={40} strokeWidth={1.4} className="text-primary" />
              <h3 className="mt-5 text-base font-semibold text-slate-900">{tr(title)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{tr(text)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="bg-slate-50 border-y border-slate-200 scroll-mt-16" aria-labelledby="how-heading">
        <div className={`${wrap} py-12`}>
          <h2 id="how-heading" className={heading}>{tr("How Needlyy Works")}</h2>
          <ol className="mt-7 grid md:grid-cols-3 gap-8">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid place-items-center w-11 h-11 rounded-full bg-primary/10 text-green-700 font-display font-semibold shrink-0">0{i + 1}</span>
                <div>
                  <h3 className="font-semibold text-slate-900">{tr(step.title)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{tr(step.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-label="Why use Needlyy" className={`${wrap} py-8 grid md:grid-cols-3 gap-6 md:gap-8`}>
        {TRUST.map(({ title, text, Icon }) => (
          <div key={title} className="flex items-center gap-4">
            <Icon size={32} strokeWidth={1.5} className="text-primary shrink-0" />
            <div><h3 className="font-semibold text-slate-900">{tr(title)}</h3><p className="text-sm text-slate-600">{tr(text)}</p></div>
          </div>
        ))}
      </section>
    </AppShell>
  );
}
