import DashboardShell from "@/components/dashboard/DashboardShell";
import { DashboardHeading, EmptyState, LoadingState } from "@/components/dashboard/WorkspaceWidgets";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import { removeFeedComment, removeFeedPost, removeJobRequest, removeReview, setJobStatus, subscribeRecent } from "@/lib/firestore/admin";
import { subscribeComments, type FSPost, type FSPostComment } from "@/lib/firestore/feed";
import type { FSJobRequest } from "@/lib/firestore/jobRequests";
import { tsToIso } from "@/lib/firestore/normalize";
import type { FSReview } from "@/lib/firestore/reviews";
import { timeAgo } from "@/lib/format";
import { usePageTitle } from "@/lib/usePageTitle";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

const TABS = [["feedPosts", "Feed posts"], ["jobRequests", "Job requests"], ["reviews", "Reviews"]] as const;
type Tab = (typeof TABS)[number][0];
type Row = { id: string; title: string; by: string; text: string; createdAt: unknown; extra: string; status?: "open" | "closed" };
type Pending = { title: string; body: string; run: () => Promise<void> };
const MAX = 200;

const toRow: Record<Tab, (d: never) => Row> = {
  feedPosts: (p: FSPost) => ({ id: p.id, title: p.title, by: p.authorName, text: p.description, createdAt: p.createdAt, extra: p.category }),
  jobRequests: (j: FSJobRequest) => ({ id: j.id, title: j.title, by: j.authorName, text: j.description, createdAt: j.createdAt, extra: `${j.category} · ${j.district} · ${j.status}`, status: j.status }),
  reviews: (r: FSReview) => ({ id: r.id, title: `${r.rating} / 5 stars`, by: r.author, text: r.text, createdAt: r.createdAt, extra: r.reply ? `Seller replied: ${r.reply}` : "No seller reply" }),
};

export default function Content() {
  usePageTitle("Content — Admin");
  const [tab, setTab] = useState<Tab>("feedPosts");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [openPost, setOpenPost] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);

  useEffect(() => {
    setRows(null); setError(false); setOpenPost("");
    return subscribeRecent<never>(tab, MAX, (docs) => setRows(docs.map(toRow[tab])), () => setError(true));
  }, [tab]);

  const shown = (rows ?? []).filter((r) => `${r.title} ${r.by} ${r.text}`.toLowerCase().includes(search.toLowerCase()));
  const askRemove = (row: Row) => setPending({
    title: "Remove this permanently?", body: `“${row.title}” by ${row.by} will be deleted from the website. This cannot be undone.`,
    run: () => tab === "feedPosts" ? removeFeedPost(row.id, row.title) : tab === "reviews" ? removeReview(row.id, row.by, row.text) : removeJobRequest(row.id, row.title),
  });
  const toggleJob = (row: Row) => setJobStatus(row.id, row.title, row.status === "open" ? "closed" : "open")
    .then(() => toast.success("Job request updated."), () => toast.error("Could not update this job request."));

  return <DashboardShell>
    <DashboardHeading eyebrow="KEEP IT CLEAN" title="Content" description={`Review and remove what people post. Shows the latest ${MAX} of each type.`} />
    <div className="mb-5 flex flex-wrap gap-2">
      {TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`h-11 rounded-xl px-4 text-sm font-semibold ${tab === id ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>{label}</button>)}
      <input aria-label="Search content" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by words or name" className="h-11 min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm" />
    </div>
    {error && <div className="dashboard-data-warning" role="alert">This content could not be loaded. Check your connection and permissions.</div>}
    {!rows && !error ? <LoadingState /> : !shown.length ? !error && <EmptyState title={search ? "Nothing matches your search" : "Nothing here yet"} body={search ? "Try a different word." : "New posts will appear here as people add them."} /> :
      <div className="space-y-3">{shown.map((r) => <article key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-64"><h2 className="break-words font-semibold text-slate-900">{r.title}</h2><p className="text-sm text-slate-500">{r.by} · {timeAgo(new Date(tsToIso(r.createdAt)))} · {r.extra}</p></div>
          <div className="flex flex-wrap gap-2">
            {tab === "feedPosts" && <Action onClick={() => setOpenPost(openPost === r.id ? "" : r.id)}>{openPost === r.id ? "Hide comments" : "Comments"}</Action>}
            {tab === "jobRequests" && <Action onClick={() => void toggleJob(r)}>{r.status === "open" ? "Close" : "Reopen"}</Action>}
            <Action danger onClick={() => askRemove(r)}>Remove</Action>
          </div>
        </div>
        <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-700">{r.text}</p>
        {openPost === r.id && <Comments postId={r.id} onRemove={(c) => setPending({ title: "Remove this comment?", body: `“${c.text}” by ${c.authorName} will be deleted. This cannot be undone.`, run: () => removeFeedComment(r.id, c.id, c.text) })} />}
      </article>)}</div>}
    <ConfirmDialog open={!!pending} title={pending?.title ?? ""} body={pending?.body ?? ""} confirm="Remove" onClose={() => setPending(null)} onConfirm={async () => {
      try { await pending!.run(); toast.success("Removed from the website."); } catch { toast.error("Could not remove this. Please try again."); }
    }} />
  </DashboardShell>;
}

function Action({ danger, onClick, children }: { danger?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" onClick={onClick} className={`h-10 rounded-xl border px-4 text-sm font-semibold ${danger ? "border-rose-200 text-rose-700 hover:bg-rose-50" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}>{children}</button>;
}

function Comments({ postId, onRemove }: { postId: string; onRemove: (comment: FSPostComment) => void }) {
  const [comments, setComments] = useState<FSPostComment[] | null>(null);
  useEffect(() => subscribeComments(postId, setComments, () => { setComments([]); toast.error("Could not load comments."); }), [postId]);
  return <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
    {!comments && <li className="text-slate-500">Loading comments…</li>}
    {comments?.length === 0 && <li className="text-slate-500">No comments.</li>}
    {comments?.map((c) => <li key={c.id} className="flex items-center justify-between gap-3"><p className="min-w-0 break-words"><strong>{c.authorName}</strong> {c.text}</p><Action danger onClick={() => onRemove(c)}>Remove</Action></li>)}
  </ul>;
}
