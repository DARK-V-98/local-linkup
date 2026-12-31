import { useLang } from "@/lib/lang";
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import PostComposer from "@/components/feed/PostComposer";
import PostCard from "@/components/feed/PostCard";
import { useCategories } from "@/hooks/useCategories";
import { useFeed } from "@/hooks/useFeed";
import { usePlatformStats } from "@/hooks/usePlatformStats";
import { BOOSTS } from "@/data/plans";
import { usePageTitle } from "@/lib/usePageTitle";

export default function Feed() {
  const { lang, tr } = useLang();
  const { categories } = useCategories();
  const { posts: allPosts, loading } = useFeed();
  const stats = usePlatformStats();
  usePageTitle("Live Feed");
  const [filter, setFilter] = useState<string>("All");

  const posts = useMemo(() => {
    if (filter === "All") return allPosts;
    return allPosts.filter((p) => p.category === filter);
  }, [filter, allPosts]);

  const filters = ["All", ...categories.slice(0, 8).map((c) => c.name)];

  return (
    <AppShell fullBleed>
      <div className="feed-page">
        {/* Page heading */}
        <header className="feed-page-heading">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-green-800 bg-primary/10 px-4 py-1.5 rounded-full">
            <i className="fas fa-bolt" /> {tr("Live Feed & Seller Ads")}
          </span>
          <h1 className="mt-4 font-display text-3xl md:text-5xl font-semibold text-slate-900">
            {tr("What sellers are offering today")}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {tr("Discover local skills, share your work, and make a connection.")}
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-medium text-slate-700">
            {[
              ["fa-layer-group", loading ? tr("Loading posts") : allPosts.length === 1 && lang === "en" ? "1 post" : tr("{n} posts", { n: allPosts.length })],
              ["fa-user", stats.loading ? tr("Loading sellers") : stats.sellerCount === 1 && lang === "en" ? "1 seller with services" : tr("{n} sellers with services", { n: stats.sellerCount })],
              ["fa-tag", "Free to post"],
              ["fa-location-dot", "Sri Lanka wide"],
            ].map(([icon, label]) => <li key={icon} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5"><i className={`fas ${icon} text-primary text-xs`} />{tr(label)}</li>)}
          </ul>
        </header>

        <div className="feed-layout">
          {/* Left rail */}
          <aside className="hidden lg:block space-y-4">
            <div className="bg-card border border-border rounded-xl p-4 feed-sticky">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 px-2">{tr("Browse")}</p>
              <nav className="flex flex-col gap-1">
                {filters.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`text-left px-3 py-2 rounded-sm text-sm font-medium flex items-center gap-2 transition ${
                      filter === f
                        ? "bg-primary text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <i className={`fas ${f === "All" ? "fa-globe" : "fa-tag"} w-4`} />
                    {f === "All" ? tr(f) : f}
                  </button>
                ))}
              </nav>
              <Link to="/post-request" className="mt-4 grid h-11 place-items-center rounded-sm border border-slate-300 text-sm font-semibold hover:border-slate-500">{tr("Post Your Own Request")}</Link>
            </div>
          </aside>

          {/* Feed */}
          <section className="space-y-4 min-w-0">
            <PostComposer />

            {/* Mobile filter strip */}
            <div className="feed-filters lg:hidden">
              <div className="flex gap-2 pb-1">
                {filters.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition ${
                      filter === f
                        ? "bg-primary text-white"
                        : "bg-card border border-border text-muted-foreground"
                    }`}
                  >
                    {f === "All" ? tr(f) : f}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-64 rounded-xl bg-foreground/5 animate-pulse" />
              ))
            ) : posts.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-10 text-center text-muted-foreground">
                <i className="fas fa-inbox text-3xl mb-3 block" />
                {tr(filter === "All"
                  ? "No posts yet — be the first to share something."
                  : "No posts in this category yet.")}
              </div>
            ) : (
              posts.map((p) => <PostCard key={p.id} post={p} />)
            )}
          </section>

          {/* Useful discovery links instead of fabricated rankings and follow buttons. */}
          <aside className="space-y-4 lg:col-start-2 xl:col-start-auto">
            <section aria-labelledby="promote-heading" className="bg-card border border-border rounded-xl p-5">
              <h2 id="promote-heading" className="font-semibold text-lg text-slate-900">{tr("Promote your service")}</h2>
              <p className="mt-1 text-sm text-slate-600">{tr("Paid boosts are launching soon.")}</p>
              <ul className="my-4 space-y-2">
                {BOOSTS.map((b) => <li key={b.id} className="flex justify-between gap-2 rounded-sm border border-slate-200 px-3 py-2.5 text-sm"><span>{b.label} Boost</span><span className="font-medium">Rs. {b.price.toLocaleString()}</span></li>)}
              </ul>
              <Link to="/pricing" className="grid h-11 place-items-center rounded-sm bg-secondary hover:bg-blue-700 text-white text-sm font-semibold">{tr("See plans & boosts")}</Link>
            </section>
            <div className="bg-card border border-border rounded-xl p-5 space-y-3">
              <h2 className="font-semibold text-lg text-slate-900">{tr("Make a connection")}</h2>
              <Link to="/browse" className="grid h-11 place-items-center rounded-sm border border-slate-300 text-sm font-semibold hover:border-slate-500">{tr("Explore services")}</Link>
              <Link to="/hotels" className="grid h-11 place-items-center rounded-sm border border-slate-300 text-sm font-semibold hover:border-slate-500">{tr("Hotels & stays")}</Link>
              <Link to="/post-request" className="text-sm font-bold text-primary block py-3">{tr("Tell sellers what you need →")}</Link>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
