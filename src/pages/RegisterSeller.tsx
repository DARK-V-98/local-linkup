import AuthShell from "@/components/auth/AuthShell";
import GoogleIcon from "@/components/auth/GoogleIcon";
import { PageLoader } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { useCategories } from "@/hooks/useCategories";
import { afterSignIn,becomeSeller,getUser,signInWithGoogle,signOutFirebase,signUpSeller,type AuthUser } from "@/lib/auth";
import { submitVerification } from "@/lib/firestore/workflows";
import { validateUpload } from "@/lib/validation";
import { FormEvent,useEffect,useState } from "react";
import { Link,useNavigate,useSearchParams } from "react-router-dom";
import { toast } from "sonner";

type SellerType = "individual" | "business";

export default function RegisterSeller() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [businessKind,setBusinessKind] = useState(searchParams.get("business")==="hotel"?"hotel":"general");
  const { categories, loading: categoriesLoading } = useCategories();
  const [type, setType] = useState<SellerType>(searchParams.has("business")?"business":"individual");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step fields unmount when the step changes, so each step's values must be
  // captured on submit — a FormData read at step 3 only sees step 3's inputs.
  const [step1Data, setStep1Data] = useState({ name: "", email: "", phone: "", password: "" });
  const [step2Data, setStep2Data] = useState({
    category: searchParams.get("category") ?? "", city: "", bio: "", businessName: "", experience:"", skills:"", brn:"", teamSize:"", website:"", address:"",
  });

  const totalSteps = 3;
  const { newSellerApplications } = usePlatformSettings();

  // A signed-in buyer upgrades their own account, so they need no email or password here.
  const { user, loading: authLoading } = useAuth();
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<AuthUser | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  useEffect(() => {
    if (authLoading) return;
    if (user?.role === "buyer") {
      if (account?.id !== user.id) {
        setAccount(user);
        setStep1Data({ name: user.name, email: user.email, phone: user.phone ?? "", password: "" });
      }
    } else if (!user) setAccount(null);
    // Checked on arrival only: the role also changes to seller while this form is being submitted.
    else if (!ready) { navigate(afterSignIn(user), { replace: true }); return; }
    setReady(true);
  }, [user, authLoading, ready, account?.id, navigate]);

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn.role !== "buyer") navigate(afterSignIn(signedIn));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google sign-in failed.";
      if (!message.includes("popup-closed")) toast.error(message);
    } finally {
      setGoogleLoading(false);
    }
  };

  const next = () => setStep((s) => Math.min(totalSteps, s + 1));
  const back = () => setStep((s) => Math.max(1, s - 1));

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);

    if (step === 1) {
      const name = data.get("name") as string;
      const phone = data.get("phone") as string;
      if (account) {
        if (!name.trim() || !phone.trim()) { toast.error("Please fill in all required fields."); return; }
        setStep1Data({ name, email: account.email, phone, password: "" });
        next();
        return;
      }
      const email = data.get("email") as string;
      const password = data.get("password") as string;
      const confirm = data.get("confirm") as string;
      if (!name || !email || !phone || !password) { toast.error("Please fill in all required fields."); return; }
      if (password.length < 8) { toast.error("Password must be at least 8 characters."); return; }
      if (password !== confirm) { toast.error("Passwords don't match."); return; }
      setStep1Data({ name, email, phone, password });
      next();
      return;
    }

    if (step === 2) {
      const category = (data.get("category") as string) ?? "";
      const bio = (data.get("bio") as string) ?? "";
      const businessName = (data.get("businessName") as string) ?? "";
      // Businesses give an address rather than a city field
      const city = (data.get("city") as string) || "Colombo";
      if (!category && !(type === "business" && businessKind === "hotel")) { toast.error("Please select a primary category."); return; }
      setStep2Data({ category: businessKind === "hotel" && type === "business" ? "Hotels & Accommodation" : category, city, bio, businessName, experience:String(data.get("experience") ?? ""), skills:String(data.get("skills") ?? ""), brn:String(data.get("brn") ?? ""), teamSize:String(data.get("teamSize") ?? ""), website:String(data.get("website") ?? ""), address:String(data.get("address") ?? "") });
      next();
      return;
    }

    if (step < totalSteps) {
      next();
      return;
    }

    // Step 3 — final submit
    if (!step2Data.category) {
      toast.error("Please go back and select a primary category.");
      setStep(2);
      return;
    }
    try {
      const keys = type === "business" ? ["brnDoc","ownerId"] : ["idFront","idBack","selfie"];
      for (const key of keys) { const file=data.get(key); if (!(file instanceof File) || !file.size) throw new Error("Upload all required verification documents."); validateUpload(file); }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Check your documents."); return; }
    if (!newSellerApplications) { toast.error("New seller applications are paused right now. Please try again later."); return; }
    setLoading(true);
    try {
      const existing=getUser();
      if (account) {
        // Already a seller here means only the document upload failed last time.
        if (existing?.role !== "seller") await becomeSeller({
          name: step1Data.name, phone: step1Data.phone, district: step2Data.city, sellerCategory: step2Data.category,
          bio: step2Data.bio, sellerType: type, businessName: step2Data.businessName,
        });
      } else if (!existing || existing.email.toLowerCase() !== step1Data.email.trim().toLowerCase()) await signUpSeller({
        name: step1Data.name,
        email: step1Data.email,
        phone: step1Data.phone,
        password: step1Data.password,
        sellerCategory: step2Data.category,
        district: step2Data.city,
        bio: step2Data.bio,
        sellerType: type,
        businessName: step2Data.businessName || undefined,
      });
      await submitVerification(data,{sellerType:type,businessRegistration:step2Data.brn,experience:step2Data.experience,skills:step2Data.skills,teamSize:step2Data.teamSize,website:step2Data.website,address:step2Data.address,taxNumber:String(data.get("tin") ?? "")});
      toast.success(account ? "Your application and documents were sent for review." : "Application and documents saved for review. Check your email to verify ownership.");
      navigate(type === "business" && businessKind === "hotel" ? "/dashboard/hotel/property" : "/dashboard/seller");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      if (msg.includes("email-already-in-use")) {
        toast.error("This email already has an account. Sign in first, then fill in this form. You keep the same account.");
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!ready) return <PageLoader />;

  return (
    <AuthShell
      eyebrow={<><i className="fas fa-briefcase" /> Become a Seller</>}
      title={<>Start earning on <span className="text-gradient-brand">Needlyy.</span></>}
      subtitle="Tell us about yourself and your business. Verification keeps the marketplace safe for everyone."
      footer={account ? <Link to="/dashboard/buyer" className="font-bold text-foreground hover:text-primary">Continue as a buyer instead</Link> :
        <>
          Already have an account?{" "}
          <Link to="/login?redirect=%2Fregister%2Fseller" className="font-bold text-foreground hover:text-primary">Sign in</Link>
          {" · "}
          Looking to hire instead?{" "}
          <Link to="/register/buyer" className="font-bold text-foreground hover:text-primary">Sign up as a buyer</Link>
        </>
      }
    >
      {/* Type toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        <TypeToggle active={type === "individual"} onClick={() => setType("individual")} icon="fa-user" label="Individual" sub="Freelancer / sole trader" />
        <TypeToggle active={type === "business"} onClick={() => setType("business")} icon="fa-building" label="Business" sub="Registered company" />
      </div>

      {/* Step indicator */}
      <Stepper step={step} total={totalSteps} labels={["Account", type === "business" ? "Business" : "Profile", "Verification"]} />

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        {step === 1 && (
          <div key={account?.id ?? "new"} className="space-y-5">
            {account ? (
              <p className="rounded-xl border border-border bg-slate-50 p-4 text-sm break-words">
                You are signed in as <strong>{account.email}</strong>. This account will become a seller account, and your bookings and messages stay.{" "}
                <button type="button" className="font-bold text-primary" onClick={() => void signOutFirebase().catch(() => toast.error("Could not sign out. Please try again."))}>Use another account</button>
              </p>
            ) : (
              <>
                <button type="button" disabled={googleLoading} onClick={handleGoogle} className="flex w-full items-center justify-center gap-2.5 rounded-full border border-border bg-background py-3 font-semibold transition hover:bg-foreground/5 disabled:opacity-60"><GoogleIcon />Continue with Google</button>
                <p className="text-center text-xs text-muted-foreground">or fill in your details</p>
              </>
            )}
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Full name" name="name" autoComplete="name" defaultValue={step1Data.name} placeholder="Saman Perera" icon="fa-user" required />
              <Field label="Phone" name="phone" autoComplete="tel" defaultValue={step1Data.phone} placeholder="+94 77 123 4567" icon="fa-phone" type="tel" required />
            </div>
            {!account && <>
            <Field label="Email" name="email" autoComplete="email" defaultValue={step1Data.email} placeholder="you@example.com" icon="fa-envelope" type="email" required />
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Password" name="password" autoComplete="new-password" defaultValue={step1Data.password} placeholder="••••••••" icon="fa-lock" type="password" required />
              <Field label="Confirm password" name="confirm" autoComplete="new-password" defaultValue={step1Data.password} placeholder="••••••••" icon="fa-lock" type="password" required />
            </div>
            </>}
          </div>
        )}

        {step === 2 && type === "individual" && (
          <>
            <div className="grid md:grid-cols-2 gap-4">
              <SelectField
                label="Primary category"
                name="category"
                icon="fa-layer-group"
                defaultValue={step2Data.category}
                disabled={categoriesLoading}
                required
              >
                <option value="">{categoriesLoading ? "Loading categories…" : "Select a category"}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </SelectField>
              <Field label="Years of experience" name="experience" defaultValue={step2Data.experience} placeholder="3" icon="fa-clock" type="number" min={0} required />
            </div>
            <Field label="City" name="city" defaultValue={step2Data.city} placeholder="Colombo" icon="fa-location-dot" required />
            <TextareaField label="About you" name="bio" defaultValue={step2Data.bio} rows={4} placeholder="Tell buyers what makes your service special..." icon="fa-pen" required />
            <Field label="Skills (comma separated)" name="skills" defaultValue={step2Data.skills} placeholder="Plumbing, Pipe fitting, Leak repair" icon="fa-tags" required />
          </>
        )}

        {step === 2 && type === "business" && (
          <>
            <label className="block text-sm font-bold">Business type<select value={businessKind} onChange={e=>setBusinessKind(e.target.value)} className="mt-2 block w-full border rounded-xl p-3"><option value="general">General services business</option><option value="hotel">Hotel / accommodation</option></select></label>
            {businessKind === "hotel" && <p className="text-sm text-slate-500">After identity submission, set up your dedicated hotel workspace, rooms, packages and extras.</p>}
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Business name" name="businessName" defaultValue={step2Data.businessName} placeholder="Lanka Home Services (Pvt) Ltd" icon="fa-building" required />
              <Field label="Business reg. number" name="brn" defaultValue={step2Data.brn} placeholder="PV 12345" icon="fa-file-contract" required />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <SelectField
                label="Primary category"
                name="category"
                icon="fa-layer-group"
                defaultValue={step2Data.category}
                disabled={categoriesLoading || businessKind === "hotel"}
                required={businessKind !== "hotel"}
              >
                <option value="">{categoriesLoading ? "Loading categories…" : "Select a category"}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </SelectField>
              <SelectField label="Team size" name="teamSize" defaultValue={step2Data.teamSize} icon="fa-people-group" required>
                <option value="">Select size</option>
                <option>1-5</option>
                <option>6-20</option>
                <option>21-50</option>
                <option>50+</option>
              </SelectField>
            </div>
            <Field label="District" name="city" defaultValue={step2Data.city} placeholder="Colombo" icon="fa-location-dot" required />
            <Field label="Business address" name="address" defaultValue={step2Data.address} placeholder="123 Galle Rd, Colombo 03" icon="fa-location-dot" required />
            <Field label="Website (optional)" name="website" defaultValue={step2Data.website} placeholder="https://yourbusiness.lk" icon="fa-globe" type="url" />
            <TextareaField label="About your business" name="bio" defaultValue={step2Data.bio} rows={4} placeholder="What does your business do?" icon="fa-pen" required />
          </>
        )}

        {step === 3 && (
          <>
            <div className="bg-secondary/5 border border-secondary/20 rounded-2xl p-4 flex gap-3">
              <i className="fas fa-shield-halved text-secondary mt-1" />
              <div className="text-sm">
                <div className="font-bold text-foreground">Verification keeps Needlyy trusted</div>
                <p className="text-muted-foreground mt-1">
                  Your documents are private. Our admin team reviews them before granting seller verification.
                </p>
              </div>
            </div>

            {type === "individual" ? (
              <>
                <div className="grid md:grid-cols-2 gap-4">
                  <Field label="NIC number" name="nic" placeholder="200312345678 / 991234567V" icon="fa-id-card" required />
                  <SelectField label="ID type" name="idType" icon="fa-passport" required>
                    <option>National ID (NIC)</option>
                    <option>Passport</option>
                    <option>Driving license</option>
                  </SelectField>
                </div>
                <FileField label="ID document (front)" name="idFront" icon="fa-id-card" />
                <FileField label="ID document (back)" name="idBack" icon="fa-id-card" />
                <FileField label="Selfie holding ID" name="selfie" icon="fa-camera" />
              </>
            ) : (
              <>
                <Field label="Tax (TIN) number" name="tin" placeholder="123456789-7000" icon="fa-receipt" required />
                <FileField label="Business registration certificate" name="brnDoc" icon="fa-file-contract" />
                <FileField label="Owner's NIC / Passport" name="ownerId" icon="fa-id-card" />
                <FileField label="Tax certificate (optional)" name="taxDoc" icon="fa-receipt" />
              </>
            )}

            <label className="flex items-start gap-3 text-sm text-muted-foreground">
              <input type="checkbox" required className="mt-1 accent-[hsl(var(--primary))]" />
              <span>
                I confirm the information is accurate and I agree to Needlyy's{" "}
                <Link to="/terms" className="text-foreground font-semibold hover:text-primary">Seller Terms</Link>.
              </span>
            </label>
          </>
        )}

        <div className="flex items-center justify-between pt-2 gap-3">
          {step > 1 ? (
            <button type="button" onClick={back} className="px-5 py-3 rounded-full font-semibold border border-border hover:bg-foreground/5 transition inline-flex items-center gap-2">
              <i className="fas fa-arrow-left" /> Back
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-primary-foreground px-7 py-3 rounded-full font-bold hover:bg-green-700 transition disabled:opacity-60 inline-flex items-center gap-2"
          >
            {loading ? <i className="fas fa-spinner fa-spin" /> : null}
            {step < totalSteps ? (<>Continue <i className="fas fa-arrow-right" /></>) : (<><i className="fas fa-paper-plane" /> Submit application</>)}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

function TypeToggle({ active, onClick, icon, label, sub }: { active: boolean; onClick: () => void; icon: string; label: string; sub: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-xl px-4 py-3 transition flex items-center gap-3 ${
        active ? "bg-white border-2 border-primary" : "bg-white border-2 border-border hover:border-slate-400"
      }`}
    >
      <span className={`grid place-items-center w-10 h-10 rounded-xl ${active ? "bg-gradient-brand text-primary-foreground" : "bg-foreground/10 text-foreground"}`}>
        <i className={`fas ${icon}`} />
      </span>
      <span>
        <span className="block font-bold text-sm">{label}</span>
        <span className="block text-xs text-muted-foreground">{sub}</span>
      </span>
    </button>
  );
}

function Stepper({ step, total, labels }: { step: number; total: number; labels: string[] }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => {
        const idx = i + 1;
        const done = idx < step;
        const active = idx === step;
        return (
          <div key={i} className="flex-1 flex items-center gap-2">
            <div
              className={`grid place-items-center w-8 h-8 rounded-full text-xs font-bold transition ${
                done
                  ? "bg-primary text-primary-foreground"
                  : active
                  ? "bg-foreground text-background"
                  : "bg-foreground/10 text-muted-foreground"
              }`}
            >
              {done ? <i className="fas fa-check" /> : idx}
            </div>
            <span className={`text-xs font-semibold ${active ? "text-foreground" : "text-muted-foreground"} hidden sm:inline`}>
              {labels[i]}
            </span>
            {i < total - 1 && <div className={`flex-1 h-0.5 rounded-full ${done ? "bg-primary" : "bg-foreground/10"}`} />}
          </div>
        );
      })}
    </div>
  );
}

function Field({ label, name, icon, ...rest }: { label: string; name: string; icon: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5" htmlFor={name}>{label}</label>
      <div className="relative">
        <i className={`fas ${icon} absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm`} />
        <input
          id={name}
          name={name}
          className="w-full bg-background border border-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition"
          {...rest}
        />
      </div>
    </div>
  );
}

function SelectField({ label, name, icon, children, ...rest }: { label: string; name: string; icon: string; children: React.ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5" htmlFor={name}>{label}</label>
      <div className="relative">
        <i className={`fas ${icon} absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm`} />
        <select
          id={name}
          name={name}
          className="w-full bg-background border border-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition appearance-none"
          {...rest}
        >
          {children}
        </select>
        <i className="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground text-xs pointer-events-none" />
      </div>
    </div>
  );
}

function TextareaField({ label, name, icon, ...rest }: { label: string; name: string; icon: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5" htmlFor={name}>{label}</label>
      <div className="relative">
        <i className={`fas ${icon} absolute left-4 top-4 text-muted-foreground text-sm`} />
        <textarea
          id={name}
          name={name}
          className="w-full bg-background border border-input rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition resize-none"
          {...rest}
        />
      </div>
    </div>
  );
}

function FileField({ label, name, icon }: { label: string; name: string; icon: string }) {
  const [filename, setFilename] = useState<string | null>(null);
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5" htmlFor={name}>{label}</label>
      <label
        htmlFor={name}
        className="flex items-center gap-3 border-2 border-dashed border-border rounded-xl px-4 py-4 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition"
      >
        <span className="grid place-items-center w-10 h-10 rounded-xl bg-foreground/5">
          <i className={`fas ${icon} text-muted-foreground`} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold truncate">
            {filename ?? "Click to upload"}
          </span>
          <span className="block text-xs text-muted-foreground">PNG, JPG or PDF · max 5MB</span>
        </span>
        <span className="text-xs font-bold text-primary"><i className="fas fa-cloud-arrow-up mr-1" />Upload</span>
        <input
          id={name}
          name={name}
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          required={!name.includes("taxDoc")}
          className="sr-only"
          onChange={(e) => setFilename(e.target.files?.[0]?.name ?? null)}
        />
      </label>
    </div>
  );
}
