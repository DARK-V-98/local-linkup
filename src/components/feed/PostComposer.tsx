import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { useLang } from "@/lib/lang";
import { useCategories } from "@/hooks/useCategories";
import { getUser } from "@/lib/auth";
import { isFirebaseConfigured } from "@/lib/firebase";
import { addFeedPost } from "@/lib/firestore/feed";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

export default function PostComposer() {
  const { tr } = useLang();
  const { categories } = useCategories();
  const user = getUser();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const { postingOpen } = usePlatformSettings();
  const [submitting, setSubmitting] = useState(false);

  const initial = user?.name.charAt(0).toUpperCase() ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !desc.trim()) return;
    if (!postingOpen) { toast.error("New posts are paused right now. Please try again later."); return; }
    if (!user) {
      toast.error("Please sign in to publish a post.");
      return;
    }
    setSubmitting(true);

    try {
      if (isFirebaseConfigured) {
        await addFeedPost({
          authorId: user.id,
          authorName: user.name,
          authorInitial: initial ?? "U",
          authorRole: user.role === "seller" ? "seller" : "buyer",
          category: category || "General",
          title: title.trim(),
          description: desc.trim(),
          ...(price ? { price: Number(price) } : {}),
          ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
        });
      } else { throw new Error("Publishing requires a database connection."); }

      toast.success("Post published! Buyers can now discover your service.");
      setOpen(false);
      setTitle("");
      setDesc("");
      setCategory("");
      setPrice("");
      setImageUrl("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not publish your post.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpen = () => setOpen(true);

  // ── Expanded compose form ────────────────────────────────────────────────
  if (open && user) {
    return (
      <div className="bg-card border border-border rounded-xl p-5">
        {/* Author row */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-full bg-primary grid place-items-center text-primary-foreground font-bold text-lg shrink-0">
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground leading-tight">{user.name}</p>
            <p className="text-xs text-muted-foreground capitalize">{user.role} · {user.district}</p>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="w-8 h-8 rounded-full hover:bg-foreground/10 grid place-items-center text-muted-foreground transition shrink-0"
            aria-label={tr("Close")}
          >
            <i className="fas fa-xmark" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tr("Service title (e.g. Professional Logo Design)")}
            className="w-full bg-muted rounded-lg px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:font-normal placeholder:text-muted-foreground/60"
            required
            maxLength={80}
          />

          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder={tr("Describe what you offer, your experience, and why buyers should choose you…")}
            rows={3}
            className="w-full bg-muted rounded-lg px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/60"
            required
            maxLength={400}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-muted rounded-lg px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none"
              >
                <option value="">{tr("Category…")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
              <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs pointer-events-none" />
            </div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold pointer-events-none">Rs.</span>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                type="number"
                min={0}
                className="w-full bg-muted rounded-lg pl-10 pr-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 [appearance:textfield]"
              />
            </div>
          </div>

          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            type="url"
            pattern="https://.+"
            title="A link that starts with https://"
            maxLength={2000}
            aria-label={tr("Photo link (optional)")}
            placeholder={tr("Photo link (optional)")}
            className="w-full bg-muted rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/60"
          />
          {/^https:\/\/\S+$/.test(imageUrl) && <img src={imageUrl} alt="" className="max-h-40 rounded-lg object-cover" />}

          <div className="flex justify-end pt-1">
            <button
              disabled={submitting || !title.trim() || !desc.trim()}
              className="bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-green-700 transition disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? (
                <i className="fas fa-spinner fa-spin text-xs" />
              ) : (
                <i className="fas fa-paper-plane text-xs" />
              )}
              {tr("Post Now")}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ── Collapsed / guest state ──────────────────────────────────────────────
  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-primary grid place-items-center text-primary-foreground font-bold text-lg shrink-0">
          {user ? initial : <i className="fas fa-user text-sm" />}
        </div>
        {user ? (
          <button
            onClick={handleOpen}
            className="flex-1 min-w-0 text-left px-4 py-3 rounded-full bg-muted text-muted-foreground hover:bg-foreground/5 transition text-sm"
          >
            {tr("Share a service you offer…")}
          </button>
        ) : (
          <Link
            to="/login"
            className="flex-1 min-w-0 text-left px-4 py-3 rounded-full bg-muted text-muted-foreground hover:bg-foreground/5 transition text-sm"
          >
            {tr("Share a service you offer…")}
          </Link>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-border">
        {[
          { icon: "fa-tag", color: "text-blue-500", label: "Service" },
          { icon: "fa-image", color: "text-emerald-500", label: "Photo" },
        ].map((item) =>
          user ? (
            <button
              key={tr(item.label)}
              onClick={handleOpen}
              className="flex items-center justify-center gap-1 sm:gap-2 py-2 min-w-0 rounded-xl hover:bg-foreground/5 text-xs sm:text-sm font-semibold text-muted-foreground transition"
            >
              <i className={`fas ${item.icon} ${item.color}`} /> {tr(item.label)}
            </button>
          ) : (
            <Link
              key={tr(item.label)}
              to="/login"
              className="flex items-center justify-center gap-1 sm:gap-2 py-2 min-w-0 rounded-xl hover:bg-foreground/5 text-xs sm:text-sm font-semibold text-muted-foreground transition"
            >
              <i className={`fas ${item.icon} ${item.color}`} /> {tr(item.label)}
            </Link>
          )
        )}
      </div>
    </div>
  );
}
