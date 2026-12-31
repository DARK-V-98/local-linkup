import { LEGAL } from "@/lib/legal";
import { useLang } from "@/lib/lang";
import AppShell from "@/components/layout/AppShell";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { submitRequest } from "@/lib/firestore/workflows";
import { usePageTitle } from "@/lib/usePageTitle";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";

export default function Contact() {
  const { lang, tr } = useLang();
  const {supportPhone,supportEmail,businessAddress}=usePlatformSettings();
  usePageTitle("Contact & Support");
  const prefill = (useLocation().state as { message?: string } | null)?.message ?? "";
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form=e.currentTarget; setLoading(true);
    try { await submitRequest("contact",Object.fromEntries(new FormData(form)) as Record<string,string>); form.reset(); toast.success("Your message is saved. Support can now review it."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not send your message."); }
    finally { setLoading(false); }
  };

  return (
    <AppShell fullBleed>
      <div className="pb-10">
        <section className="relative py-12 md:py-20 overflow-hidden bg-white">
          <div className="container mx-auto relative grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-foreground/5 rounded-full px-4 py-1.5 text-xs font-bold text-foreground/70 mb-6">
                <i className="fas fa-headset text-primary" /> {tr("Get in touch")}
              </span>
              <h1 className={`${lang === "en" ? "text-4xl md:text-7xl" : "text-3xl md:text-5xl"} font-black tracking-tight leading-tight`}>
                {tr("How can we")} <br />
                <span className="text-gradient-brand">{tr("help you?")}</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-md">
                {tr("Have a question about the platform, your account, or just want to say hi? Send a message and our support team will review it.")}
              </p>

              <div className="mt-12 space-y-6">
                {[
                  { icon: "fa-envelope", label: "Email support", val: supportEmail },
                  { icon: "fa-phone", label: "Call us", val: supportPhone || LEGAL.phone },
                  { icon: "fa-location-dot", label: "Our office", val: businessAddress || LEGAL.address },
                ].filter((item) => item.val).map((item) => (
                  <div key={item.label} className="flex items-center gap-4 group">
                    <span className="grid place-items-center w-12 h-12 rounded-2xl bg-white border border-border shadow-soft group-hover:bg-primary group-hover:text-primary-foreground transition">
                      <i className={`fas ${item.icon}`} />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{tr(item.label)}</div>
                      <div className="text-foreground font-bold">{item.val}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="relative bg-background/80 backdrop-blur-xl border border-border rounded-[2.5rem] p-8 md:p-12 shadow-glass">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-sm font-bold ml-1">{tr("Name")}</label>
                      <input name="name" required placeholder="Saman Perera" className="w-full bg-background border border-input rounded-2xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-ring transition" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold ml-1">{tr("Email")}</label>
                      <input name="email" type="email" required placeholder="saman@email.com" className="w-full bg-background border border-input rounded-2xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-ring transition" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold ml-1">{tr("Subject")}</label>
                    <select name="subject" className="w-full bg-background border border-input rounded-2xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-ring transition appearance-none">
                      <option value="General Inquiry">{tr("General Inquiry")}</option>
                      <option value="Account Support">{tr("Account Support")}</option>
                      <option value="Payment Issue">{tr("Payment Issue")}</option>
                      <option value="Become a Partner">{tr("Become a Partner")}</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold ml-1">{tr("Message")}</label>
                    <textarea name="message" defaultValue={prefill} maxLength={5000} required rows={5} placeholder={tr("How can we help?")} className="w-full bg-background border border-input rounded-2xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-ring transition resize-none" />
                  </div>
                  <button
                    disabled={loading}
                    className="w-full bg-gradient-brand text-primary-foreground py-4 rounded-2xl font-bold shadow-glow hover:scale-[1.02] active:scale-95 transition disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {loading ? <i className="fas fa-spinner fa-spin" /> : <i className="fas fa-paper-plane" />}
                    {tr("Send Message")}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
