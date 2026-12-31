import BrandMark from "@/components/BrandMark";
import { AppNotification,getNotifications } from "@/components/NotificationsDropdown";
import ServiceSearch from "@/components/ServiceSearch";
import ServicesMenu from "@/components/layout/ServicesMenu";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
import { AuthUser,getUser,signOutFirebase } from "@/lib/auth";
import { LANG_LABELS,Lang,setLang,useLang } from "@/lib/lang";
import { markNotificationsRead } from "@/lib/notifications";
import { Bell,ChevronDown,Menu,X } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { Link,NavLink,useLocation,useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface NavItem {
  to: string;
  label: string;
}

const NAV: (NavItem & { hideOnBrowse?: boolean })[] = [
  { to: "/feed", label: "Live Feed", hideOnBrowse: true },
  { to: "/overseas", label: "Overseas Care", hideOnBrowse: true },
  { to: "/emergency", label: "Emergency Help" },
  { to: "/hotels", label: "Hotels", hideOnBrowse: true },
];

const ROLE_DASHBOARD: Record<string, string> = {
  developer: "/admin",
  buyer: "/dashboard/buyer",
  seller: "/dashboard/seller",
  admin: "/admin",
};

const ROLE_QUICK_LINKS: Record<string, NavItem[]> = {
  buyer: [
    { to: "/dashboard/buyer", label: "Dashboard" },
    { to: "/dashboard/buyer/orders", label: "My Bookings" },
    { to: "/dashboard/buyer/saved", label: "Saved" },
  ],
  seller: [
    { to: "/dashboard/seller", label: "Dashboard" },
    { to: "/dashboard/seller/services", label: "My Services" },
    { to: "/dashboard/seller/inbox", label: "Inbox" },
  ],
  admin: [
    { to: "/admin", label: "Dashboard" },
    { to: "/admin/verifications", label: "Verifications" },
    { to: "/admin/users", label: "Users" },
  ],
};

const TYPE_ICON: Record<AppNotification["type"], { icon: string; color: string; bg: string }> = {
  booking_new: { icon: "fa-cart-shopping", color: "text-blue-600", bg: "bg-blue-50" },
  booking_confirmed: { icon: "fa-circle-check", color: "text-emerald-600", bg: "bg-emerald-50" },
  booking_completed: { icon: "fa-flag-checkered", color: "text-violet-600", bg: "bg-violet-50" },
  message: { icon: "fa-envelope", color: "text-sky-600", bg: "bg-sky-50" },
  review: { icon: "fa-star", color: "text-amber-500", bg: "bg-amber-50" },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 3_600_000) return `${Math.max(1, Math.floor(diff / 60_000))} min ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} hr ago`;
  if (diff < 172_800_000) return "Yesterday";
  return `${Math.floor(diff / 86_400_000)} days ago`;
}

/** Site-wide top navigation. */
export default function Header() {
  const navigate = useNavigate();
  const { siteName, announcement } = usePlatformSettings();
  const { pathname } = useLocation();
  const [user, setUserState] = useState<AuthUser | null>(() => getUser());
  const { lang, tr } = useLang();
  const [showServices, setShowServices] = useState(false);
  const [showMobile, setShowMobile] = useState(false);
  const [showLang, setShowLang] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notifs, setNotifs] = useState<AppNotification[]>(() => getNotifications());

  const servicesRef = useRef<HTMLDivElement>(null);
  const notifsRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const unread = notifs.filter((n) => !n.read).length;
  const onBrowse = pathname === "/browse";

  /* keep auth + notifications in sync */
  useEffect(() => {
    const syncAuth = () => setUserState(getUser());
    const syncNotifs = () => setNotifs(getNotifications());
    window.addEventListener("needly-auth-change", syncAuth);
    window.addEventListener("needly-notifications-change", syncNotifs);
    return () => {
      window.removeEventListener("needly-auth-change", syncAuth);
      window.removeEventListener("needly-notifications-change", syncNotifs);
    };
  }, []);

  /* outside click and Escape close the menus */
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const outside = (ref: React.RefObject<HTMLDivElement>) => ref.current && !ref.current.contains(e.target as Node);
      if (outside(servicesRef)) setShowServices(false);
      if (outside(notifsRef)) setShowNotifs(false);
      if (outside(langRef)) setShowLang(false);
      if (outside(userRef)) setShowUserMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setShowServices(false); setShowNotifs(false); setShowLang(false); setShowUserMenu(false); setShowMobile(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => { setShowMobile(false); setShowServices(false); }, [pathname]);

  const pickLang = (l: Lang) => {
    setLang(l);
    setShowLang(false);
  };

  const markAllRead=()=>{void markNotificationsRead().catch(()=>toast.error("Could not update notifications."));};
  const markRead=(id:string)=>{void markNotificationsRead(id).catch(()=>toast.error("Could not update notifications."));};

  const handleSignOut = async () => {
    try { await signOutFirebase(); } catch { toast.error("Could not sign out."); return; }
    setShowUserMenu(false);
    navigate("/");
  };

  const userInitial = user?.name?.charAt(0)?.toUpperCase() ?? "U";
  const dashboardLink = user ? ROLE_DASHBOARD[user.role] ?? "/" : "/login";
  const quickLinks = user ? ROLE_QUICK_LINKS[user.role] ?? [] : [];
  const canBecomeProvider = !user || user.role === "buyer";
  // Sinhala and Tamil labels are wider than English ones.
  const navSize = lang === "en" ? "text-sm" : "text-[13px]";
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap ${navSize} font-medium transition hover:text-primary ${isActive ? "text-green-700" : "text-slate-800"}`;

  return (
    <>
    {announcement && <p role="status" className="bg-slate-900 px-4 py-2.5 text-center text-sm font-medium text-white break-words">{announcement}</p>}
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className={`mx-auto flex items-center gap-4 xl:gap-6 h-[68px] px-4 md:px-6 ${onBrowse ? "" : "max-w-[1240px]"}`}>
        <Link to="/" className="flex items-center gap-2 shrink-0 font-display text-[22px] font-semibold tracking-tight text-slate-900">
          <BrandMark size={34} />{siteName}
        </Link>

        {onBrowse && <ServiceSearch className="hidden xl:flex flex-1 min-w-[340px] max-w-[470px]" />}

        <nav aria-label="Main" className={`hidden items-center ${lang === "en" ? "lg:flex gap-3 xl:gap-6" : "xl:flex gap-4"}`}>
          <div className="relative" ref={servicesRef}>
            <button
              type="button"
              aria-expanded={showServices}
              onClick={() => setShowServices((v) => !v)}
              className={`inline-flex items-center gap-1 whitespace-nowrap ${navSize} font-medium transition hover:text-primary ${showServices || onBrowse ? "text-green-700" : "text-slate-800"}`}
            >
              {tr("Browse Services")} <ChevronDown size={15} className={`transition ${showServices ? "rotate-180" : ""}`} />
            </button>
            {showServices && <div className="absolute left-0 top-full pt-4 -ml-40"><ServicesMenu onNavigate={() => setShowServices(false)} /></div>}
          </div>
          {NAV.filter((item) => lang !== "ta" || item.to !== "/overseas").map((item) => <NavLink key={item.to} to={item.to} className={(s) => `${navClass(s)} ${onBrowse && item.hideOnBrowse ? "xl:hidden 2xl:inline" : ""}`}>{tr(item.label)}</NavLink>)}
          {canBecomeProvider && <NavLink to="/register/seller" className={navClass}>{tr("Become a Provider")}</NavLink>}
        </nav>

        <div className="flex items-center gap-2 ml-auto shrink-0">
            {/* Language */}
            <div className={`relative hidden ${onBrowse ? "2xl:block" : "xl:block"}`} ref={langRef}>
              <button
                onClick={() => setShowLang((v) => !v)}
                className="h-10 px-3 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center text-sm font-bold text-slate-700 transition"
              >
                <span className="flex items-center gap-1.5">
                  <i className="fas fa-globe text-slate-400 text-xs" />
                  {LANG_LABELS[lang]}
                </span>
              </button>
              {showLang && (
                <div className="absolute right-0 top-full mt-2 w-32 bg-white rounded-xl border border-slate-200 shadow-xl py-1 z-50">
                  {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => pickLang(l)}
                      className={`block w-full text-left px-4 py-2 text-sm font-semibold hover:bg-slate-50 ${
                        lang === l ? "text-primary" : "text-slate-700"
                      }`}
                    >
                      {LANG_LABELS[l]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {user && (
            <div className="relative" ref={notifsRef}>
              <button
                onClick={() => setShowNotifs((v) => !v)}
                className="relative w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center transition"
                aria-label={tr("Notifications")}
              >
                <Bell size={18} className="text-slate-600" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-primary text-primary-foreground text-[9px] font-black rounded-full grid place-items-center px-1 border-2 border-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 top-full mt-3 w-80 max-w-[calc(100vw-32px)] bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="font-black text-slate-900 text-sm">{tr("Notifications")}</span>
                    {unread > 0 && (
                      <button onClick={markAllRead} className="text-[11px] font-bold text-primary hover:underline">
                        {tr("Mark all read")}
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                    {notifs.length === 0 ? (
                      <div className="px-4 py-8 text-center text-slate-400 text-xs font-semibold">{tr("No notifications yet")}</div>
                    ) : (
                      notifs.map((n) => {
                        const cfg = TYPE_ICON[n.type] ?? TYPE_ICON.message;
                        return (
                          <div
                            key={n.id}
                            onClick={() => markRead(n.id)}
                            className={`flex items-start gap-3 px-4 py-3.5 cursor-pointer hover:bg-slate-50 transition ${
                              !n.read ? "bg-blue-50/40" : ""
                            }`}
                          >
                            <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 mt-0.5 ${cfg.bg}`}>
                              <i className={`fas ${cfg.icon} text-sm ${cfg.color}`} />
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className={`text-xs font-black ${n.read ? "text-slate-700" : "text-slate-900"}`}>
                                  {n.title}
                                </span>
                                {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{n.body}</p>
                              <span className="text-[10px] text-slate-400 font-semibold mt-1 block">{timeAgo(n.createdAt)}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
            )}

            {user ? (
              <div className="relative" ref={userRef}>
                <button
                  onClick={() => setShowUserMenu((v) => !v)}
                  className="flex items-center gap-2 h-10 pl-1 pr-1 sm:pr-3 rounded-full bg-slate-100 hover:bg-slate-200 transition"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-brand grid place-items-center text-white font-black text-sm">
                    {userInitial}
                  </div>
                  <span className="hidden sm:block text-sm font-bold text-slate-800 max-w-[90px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                  <i className="fas fa-chevron-down text-[10px] text-slate-400 hidden sm:block" />
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl border border-slate-200 shadow-xl py-1 z-50">
                    <Link
                      to={dashboardLink}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <i className="fas fa-gauge-high w-4 text-slate-400" /> {tr("Dashboard")}
                    </Link>
                    {quickLinks.slice(1).map((item) => (
                      <Link key={item.to} to={item.to} onClick={() => setShowUserMenu(false)} className="block px-4 py-2.5 pl-11 text-sm font-semibold text-slate-700 hover:bg-slate-50">{tr(item.label)}</Link>
                    ))}
                    <Link
                      to={`/dashboard/${user.role === "seller" ? "seller" : "buyer"}/settings`}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <i className="fas fa-gear w-4 text-slate-400" /> {tr("Settings")}
                    </Link>
                    <div className="h-px bg-slate-100 my-1" />
                    <button
                      onClick={handleSignOut}
                      className="flex items-center gap-3 px-4 py-2.5 w-full text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <i className="fas fa-right-from-bracket w-4" /> {tr("Sign Out")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="hidden sm:grid h-10 px-3 place-items-center text-sm font-medium text-slate-900 hover:text-primary whitespace-nowrap">{tr("Sign In")}</Link>
            )}
            <Link to="/post-request" className="hidden sm:grid h-10 px-4 place-items-center rounded-sm bg-secondary hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap transition">{tr("Post a Task")}</Link>
            <button type="button" className={`${lang === "en" ? "lg:hidden" : "xl:hidden"} grid place-items-center w-11 h-11 -mr-2 text-slate-800`} aria-expanded={showMobile} aria-label={tr(showMobile ? "Close menu" : "Open menu")} onClick={() => setShowMobile((v) => !v)}>
              {showMobile ? <X size={24} /> : <Menu size={24} />}
            </button>
        </div>
      </div>

      {showMobile && (
        <nav aria-label="Mobile menu" className={`${lang === "en" ? "lg:hidden" : "xl:hidden"} absolute inset-x-0 top-full bg-white border-b border-slate-200 shadow-xl px-4 py-3 max-h-[calc(100dvh-140px)] overflow-y-auto`}>
          {[{ to: "/browse", label: "Browse Services" }, ...NAV, ...(canBecomeProvider ? [{ to: "/register/seller", label: "Become a Provider" }] : []), { to: "/pricing", label: "Provider Plans" }, { to: "/about", label: "About" }, { to: "/contact", label: "Contact" }].map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `block py-3 text-base font-medium border-b border-slate-100 ${isActive ? "text-green-700" : "text-slate-800"}`}>{tr(item.label)}</NavLink>
          ))}
          <div className="flex gap-2 py-4">
            {(Object.keys(LANG_LABELS) as Lang[]).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => pickLang(l)} className={`h-11 px-4 rounded-sm border text-sm font-medium ${lang === l ? "border-primary text-green-700" : "border-slate-200 text-slate-600"}`}>{LANG_LABELS[l]}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-2 pb-2 sm:hidden">
            <Link to={user ? dashboardLink : "/login"} className="grid h-12 place-items-center rounded-sm border border-slate-300 text-sm font-semibold">{tr(user ? "Dashboard" : "Sign In")}</Link>
            <Link to="/post-request" className="grid h-12 place-items-center rounded-sm bg-secondary text-white text-sm font-semibold">{tr("Post a Task")}</Link>
          </div>
        </nav>
      )}
    </header>
    </>
  );
}
