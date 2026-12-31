import DashboardShell from "@/components/dashboard/DashboardShell";
import { DashboardHeading, EmptyState, LoadingState } from "@/components/dashboard/WorkspaceWidgets";
import { subscribeRecent, type AdminLog } from "@/lib/firestore/admin";
import { tsToIso } from "@/lib/firestore/normalize";
import { usePageTitle } from "@/lib/usePageTitle";
import { useEffect, useState } from "react";

const MAX = 300;

export default function Activity() {
  usePageTitle("Activity log — Admin");
  const [rows, setRows] = useState<AdminLog[] | null>(null);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => subscribeRecent<AdminLog>("adminLogs", MAX, setRows, () => setError(true)), []);
  const shown = (rows ?? []).filter((r) => `${r.actorName} ${r.action} ${r.target} ${r.detail}`.toLowerCase().includes(search.toLowerCase()));

  return <DashboardShell>
    <DashboardHeading eyebrow="WHO DID WHAT" title="Activity log" description={`The latest ${MAX} admin changes. Entries cannot be edited or deleted.`} />
    {error && <div className="dashboard-data-warning" role="alert">The activity log could not be loaded. Check your connection and permissions.</div>}
    <input aria-label="Search activity" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by admin, action or name" className="mb-5 h-11 w-full max-w-md rounded-xl border border-slate-200 bg-white px-4 text-sm" />
    {!rows && !error ? <LoadingState /> : !shown.length ? !error && <EmptyState title={search ? "Nothing matches your search" : "No admin activity yet"} body={search ? "Try a different word." : "Role changes, suspensions, removals and settings changes will appear here."} /> :
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {shown.map((r) => <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 text-sm">
          <div className="min-w-0 flex-1 basis-64 break-words"><strong className="text-slate-900">{r.action}</strong> <span className="text-slate-700">{r.target}</span>{r.detail && <p className="mt-0.5 text-slate-500">{r.detail}</p>}</div>
          <p className="text-slate-500">{r.actorName} · {new Date(tsToIso(r.createdAt)).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}</p>
        </li>)}
      </ul>}
  </DashboardShell>;
}
