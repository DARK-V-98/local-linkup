import AuthShell from "@/components/auth/AuthShell";
import { PageLoader } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { afterSignIn, finishBuyerSetup, needsSetup, signOutFirebase } from "@/lib/auth";
import { useLang } from "@/lib/lang";
import { usePageTitle } from "@/lib/usePageTitle";
import { safeRedirect } from "@/lib/validation";
import { ArrowRight, BriefcaseBusiness, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const input = "mt-1.5 block h-12 w-full rounded-xl border border-input bg-background px-4 text-base sm:text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring";
const choice = "flex w-full items-center gap-4 rounded-2xl border-2 border-border bg-white p-5 text-left transition hover:border-primary";

/** First visit after Google sign-in: choose buyer or seller, then fill in that form. */
export default function Welcome() {
  usePageTitle("Welcome");
  const { tr } = useLang();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const [buyer, setBuyer] = useState(params.get("as") === "buyer");
  const [saving, setSaving] = useState(false);

  if (loading && !user) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (!needsSetup(user)) return <Navigate to={afterSignIn(user, redirect)} replace />;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSaving(true);
    try {
      // Saving completes the setup, and the check above then moves the person on.
      await finishBuyerSetup({ name: String(data.get("name")), phone: String(data.get("phone")), district: String(data.get("city")) });
      toast.success(tr("Your account is ready."));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your details. Please try again.");
      setSaving(false);
    }
  };

  return <AuthShell
    maxWidth="max-w-xl"
    title={buyer ? tr("Your details") : tr("How will you use Needlyy?")}
    subtitle={buyer ? tr("Sellers use these details to contact you about your bookings.") : tr("Choose one to finish setting up your account.")}
    footer={<>{user.email} · <button type="button" className="font-bold text-foreground hover:text-primary" onClick={() => void signOutFirebase().then(() => navigate("/login"), () => toast.error("Could not sign out. Please try again."))}>{tr("Use another account")}</button></>}
  >
    {!buyer ? <div className="space-y-4">
      <button type="button" className={choice} onClick={() => setBuyer(true)}>
        <Search className="shrink-0 text-primary" /><span className="min-w-0 flex-1"><strong className="block text-lg">{tr("I need a service")}</strong><span className="text-sm text-muted-foreground">{tr("Find and book people for your tasks.")}</span></span><ArrowRight size={18} className="shrink-0" />
      </button>
      <button type="button" className={choice} onClick={() => navigate("/register/seller")}>
        <BriefcaseBusiness className="shrink-0 text-primary" /><span className="min-w-0 flex-1"><strong className="block text-lg">{tr("I offer a service")}</strong><span className="text-sm text-muted-foreground">{tr("List your services and get bookings.")}</span></span><ArrowRight size={18} className="shrink-0" />
      </button>
    </div> : <form onSubmit={save} className="space-y-5">
      <label className="block text-sm font-semibold">{tr("Full name")}<input name="name" autoComplete="name" defaultValue={user.name} minLength={2} maxLength={100} required className={input} /></label>
      <label className="block text-sm font-semibold">{tr("Phone")}<input name="phone" type="tel" autoComplete="tel" placeholder="+94 77 123 4567" required className={input} /></label>
      <label className="block text-sm font-semibold">{tr("City")}<input name="city" autoComplete="address-level2" placeholder="Colombo" minLength={2} maxLength={200} required className={input} /></label>
      <label className="flex items-start gap-3 text-sm text-muted-foreground"><input type="checkbox" required className="mt-1 accent-[hsl(var(--primary))]" /><span>I agree to Needlyy's <Link to="/terms" className="font-semibold text-foreground hover:text-primary">Terms</Link> and <Link to="/privacy" className="font-semibold text-foreground hover:text-primary">{tr("Privacy Policy")}</Link>.</span></label>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => setBuyer(false)} className="h-12 rounded-full border border-border px-6 font-semibold">{tr("Back")}</button>
        <button disabled={saving} className="h-12 flex-1 rounded-full bg-primary px-6 font-bold text-primary-foreground disabled:opacity-60">{tr("Save and continue")}</button>
      </div>
    </form>}
  </AuthShell>;
}
