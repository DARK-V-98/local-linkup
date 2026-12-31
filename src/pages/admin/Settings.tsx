import DashboardShell from "@/components/dashboard/DashboardShell";
import { FIRESTORE_DATABASE_ID, isFirebaseConfigured } from "@/lib/firebase";
import { defaultSettings, getPlatformSettings, savePlatformSettings } from "@/lib/firestore/workflows";
import { useEffect, useState } from "react";
import { toast } from "sonner";
const TEXT_FIELDS = [
    ["siteName", "Site name"], ["supportEmail", "Support email"], ["supportPhone", "Support phone"], ["whatsappNumber", "WhatsApp number"],
    ["legalName", "Registered business name"], ["registrationNo", "Business registration number"], ["businessAddress", "Business address"],
    ["facebookUrl", "Facebook page link"], ["instagramUrl", "Instagram page link"], ["xUrl", "X page link"], ["linkedinUrl", "LinkedIn page link"],
] as const;
const SWITCHES = [
    ["registrationOpen", "Accept new registrations"], ["newSellerApplications", "Accept new seller applications"],
    ["bookingsOpen", "Accept new bookings"], ["postingOpen", "Accept new feed posts and job requests"],
    ["onlinePayments", "Show “Pay with PayHere” to buyers (turn on only after PayHere is set up)"],
] as const;
export default function Settings() {
    const [settings, setSettings] = useState(defaultSettings);
    const [saved, setSaved] = useState(defaultSettings);
    const [busy, setBusy] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => { getPlatformSettings().then(loaded => { setSettings(loaded); setSaved(loaded); }).catch(() => setError("Could not load settings. Reconnect before saving.")).finally(() => setBusy(false)); }, []);
    return <DashboardShell><div className="max-w-2xl space-y-6"><h1 className="text-3xl font-black">System settings</h1><p className="text-slate-500">The on/off switches are enforced by database security rules. Business details and social links appear on the public site once filled in.</p>{error && <p role="alert" className="text-red-600">{error}</p>}<form className="bg-white border rounded-3xl p-6 space-y-5" onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
                const names: Record<string, string> = Object.fromEntries([...TEXT_FIELDS, ...SWITCHES, ["announcement", "Announcement"]]);
                const changed = (Object.keys(names) as (keyof typeof settings)[]).filter(key => settings[key] !== saved[key]).map(key => typeof settings[key] === "boolean" ? `${names[key]}: ${settings[key] ? "on" : "off"}` : names[key]);
                await savePlatformSettings(settings, changed);
                setSaved(settings);
                toast.success("Platform settings saved.");
            }
            catch (err) {
                toast.error(err instanceof Error ? err.message : "Could not save settings.");
            }
            finally {
                setBusy(false);
            }
        }}>{TEXT_FIELDS.map(([key, label]) => <label key={key} className="block text-sm font-bold">{label}<input required={key === "siteName" || key === "supportEmail"} maxLength={254} type={key === "supportEmail" ? "email" : "text"} value={settings[key]} onChange={e => setSettings({ ...settings, [key]: e.target.value })} className="block w-full rounded-xl border p-3 mt-2"/></label>)}<label className="block text-sm font-bold">Announcement (shown at the top of the website; leave empty to hide)<textarea rows={2} maxLength={300} value={settings.announcement} onChange={e => setSettings({ ...settings, announcement: e.target.value })} className="block w-full rounded-xl border p-3 mt-2"/></label>{SWITCHES.map(([key, label]) => <label key={key} className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={settings[key]} onChange={e => setSettings({ ...settings, [key]: e.target.checked })}/>{label}</label>)}<button disabled={busy || !!error} className="rounded-xl bg-slate-900 text-white p-3 font-bold disabled:opacity-50">Save settings</button></form><section className="border rounded-2xl p-6 text-sm space-y-2"><p>Database: Cloud Firestore · {FIRESTORE_DATABASE_ID}</p><p>Firebase configured: {isFirebaseConfigured ? "Yes" : "No"}</p><p>Payments and private document access use Firebase Functions. Secrets and backups are managed in the Firebase console.</p></section></div></DashboardShell>;
}
