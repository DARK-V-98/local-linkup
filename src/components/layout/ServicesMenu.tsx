import { useLang } from "@/lib/lang";
import { useCategories } from "@/hooks/useCategories";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

/** "Browse Services" panel. Only mounted while open, so categories load on demand. */
export default function ServicesMenu({ onNavigate }: { onNavigate: () => void }) {
  const { tr } = useLang();
  const { categories, loading } = useCategories();
  const [mode, setMode] = useState<"customer" | "provider">("customer");
  const modes = [
    { id: "provider", eyebrow: "As a provider", text: "I'm looking for work in…" },
    { id: "customer", eyebrow: "As a customer", text: "I'm looking to hire someone for…" },
  ] as const;

  return (
    <div className="grid grid-cols-[210px_1fr] w-[960px] max-w-[calc(100vw-48px)] rounded-xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 overflow-hidden">
      <div className="bg-slate-100 py-6 pl-5">
        <p className="font-display text-xl font-semibold leading-tight text-slate-900 pr-5">{tr("What are you looking for?")}</p>
        <p className="mt-2 mb-5 text-[13px] text-slate-600">{tr("Pick a service category.")}</p>
        <div className="space-y-2">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`block w-full text-left rounded-l-lg border-l-4 px-3.5 py-3 transition ${mode === m.id ? "border-primary bg-white" : "border-transparent hover:bg-white/60"}`}
            >
              <span className={`block text-[11px] font-semibold uppercase tracking-wide ${mode === m.id ? "text-green-700" : "text-slate-500"}`}>{tr(m.eyebrow)}</span>
              <span className={`block mt-1 text-sm ${mode === m.id ? "font-semibold text-slate-900" : "text-slate-600"}`}>{tr(m.text)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col min-w-0">
        <div className="scrollbar-thin p-6 max-h-[min(60vh,460px)] overflow-y-auto">
        {loading ? <p className="text-sm text-slate-500">{tr("Loading categories…")}</p> : (
          <div className="columns-3 gap-6">
            {categories.map((c) => (
              <Link
                key={c.id}
                onClick={onNavigate}
                to={mode === "customer" ? `/browse?category=${encodeURIComponent(c.name)}` : `/register/seller?category=${encodeURIComponent(c.name)}`}
                className="block break-inside-avoid py-1.5 text-sm text-slate-700 hover:text-primary"
              >
                {c.name}
              </Link>
            ))}
          </div>
        )}
        </div>
        <Link onClick={onNavigate} to={mode === "customer" ? "/browse" : "/register/seller"} className="flex items-center gap-1.5 border-t border-slate-200 px-6 py-3.5 text-sm font-semibold text-green-700 hover:underline">
          {tr(mode === "customer" ? "View all services" : "Register as a provider")} <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
