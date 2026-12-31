import DashboardShell from "@/components/dashboard/DashboardShell";
import { isFirebaseConfigured } from "@/lib/firebase";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import { DEVELOPER_EMAIL,getUser,isDeveloper } from "@/lib/auth";
import { changeUserRole,setUserStatus } from "@/lib/firestore/admin";
import { subscribeToUsers,type UserProfile } from "@/lib/firestore/users";
import { useEffect,useState } from "react";
import { toast } from "sonner";

const adminSidebarItems = [
  { label: "Overview", to: "/admin", icon: "fa-chart-pie" },
  { label: "Orders", to: "/admin/orders", icon: "fa-cart-flatbed" },
  { label: "Payments", to: "/admin/payments", icon: "fa-money-bill-wave" },
  { label: "Verifications", to: "/admin/verifications", icon: "fa-user-check" },
  { label: "User Management", to: "/admin/users", icon: "fa-users" },
  { label: "Sellers", to: "/admin/sellers", icon: "fa-store" },
  { label: "Service Catalog", to: "/admin/services", icon: "fa-layer-group" },
  { label: "Categories", to: "/admin/categories", icon: "fa-tags" },
  { label: "Disputes", to: "/admin/disputes", icon: "fa-circle-exclamation" },
  { label: "System Settings", to: "/admin/settings", icon: "fa-gears" },
];

type Role = "buyer" | "seller" | "admin" | "developer";
type GivenRole = Exclude<Role, "developer">;
type UserStatus = "active" | "suspended" | "pending";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  district: string;
  status: UserStatus;
  verified: boolean;
  joinedAt: string;
  orders: number;
  spent?: number;
  earned?: number;
}

function toAdminUser(p: UserProfile): AdminUser {
  return {
    id: p.id,
    name: p.name ?? "Unnamed",
    email: p.email ?? "",
    phone: p.phone ?? "",
    role: p.email?.toLowerCase() === DEVELOPER_EMAIL ? "developer" : ((p.role ?? "buyer") as Role),
    district: p.district ?? "—",
    status: p.status ?? "active",
    verified: Boolean(p.verified),
    joinedAt: p.joinedAt ?? "",
    orders: p.totalOrders ?? 0,
    spent: p.role === "buyer" ? p.totalEarnings ?? 0 : undefined,
    earned: p.role === "seller" ? p.totalEarnings ?? 0 : undefined,
  };
}

const ROLE_STYLE: Record<Role, string> = {
  buyer: "bg-blue-50 text-blue-600 border-blue-200",
  seller: "bg-violet-50 text-violet-600 border-violet-200",
  admin: "bg-red-50 text-red-600 border-red-200",
  developer: "bg-amber-50 text-amber-700 border-amber-200",
};

const STATUS_STYLE: Record<UserStatus, string> = {
  active: "bg-emerald-50 text-emerald-600",
  suspended: "bg-rose-50 text-rose-600",
  pending: "bg-amber-50 text-amber-600",
};

const ROLE_LABEL: Record<Role, string> = { buyer: "Buyer", seller: "Seller", admin: "Admin", developer: "Owner" };
const ROLE_EFFECT: Record<GivenRole, string> = {
  admin: "They will be able to open the admin console, see all users and orders, and change website settings. Only choose this for someone you trust.",
  seller: "They will be able to list services and receive bookings. They will not have admin access.",
  buyer: "They will only be able to book services and post requests. They will not have admin access.",
};

export default function AdminUsers() {
  const me = getUser();
  const owner = isDeveloper(me);
  const [pending, setPending] = useState<{ user: AdminUser; role: GivenRole } | null>(null);
  const [email, setEmail] = useState("");
  const [emailRole, setEmailRole] = useState<GivenRole>("admin");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "all">("all");
  const [selectedId, setSelectedId] = useState("");
  const selected = users.find((u) => u.id === selectedId) ?? null;
  const setSelected = (u: AdminUser | null) => setSelectedId(u?.id ?? "");

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = subscribeToUsers(
      (docs) => {
        setUsers(docs.map(toAdminUser));
        setLoading(false);
      },
      () => {
        toast.error("Could not load users.");
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const filtered = users.filter((u) => {
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const matchStatus = statusFilter === "all" || u.status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  const toggleSuspend = async (id: string) => {
    const u = users.find((x) => x.id === id);
    if (!u) return;
    const next: UserStatus = u.status === "suspended" ? "active" : "suspended";
    try {
      await setUserStatus(u, next);
      // The snapshot listener refreshes the row; no local mutation needed.
      toast.success(next === "active" ? "User reactivated." : "User suspended.");
    } catch {
      toast.error("Could not update this user.");
    }
  };

  // The same limits are enforced by the database rules.
  const canSuspend = (u: AdminUser) => u.role !== "developer" && u.id !== me?.id && (owner || u.role !== "admin");
  const canChangeRole = (u: AdminUser) => owner && u.role !== "developer" && u.id !== me?.id;
  const askRole = (user: AdminUser, role: GivenRole) => { if (role !== user.role) setPending({ user, role }); };

  const giveRoleByEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u) { toast.error("No account uses this email. Ask them to sign up on the website first."); return; }
    if (!canChangeRole(u)) { toast.error("This account's role cannot be changed."); return; }
    if (u.role === emailRole) { toast.info(`${u.name} already has the ${ROLE_LABEL[emailRole]} role.`); return; }
    askRole(u, emailRole);
  };

  const saveRole = async () => {
    if (!pending) return;
    const { user, role } = pending;
    try {
      await changeUserRole(user, user.role, role);
      setEmail("");
      toast.success(`${user.name} is now ${role === "admin" ? "an admin" : `a ${role}`}.`);
    } catch {
      toast.error("Could not change this role. Only the owner account can do this.");
    }
  };

  const counts = {
    all: users.length,
    buyer: users.filter((u) => u.role === "buyer").length,
    seller: users.filter((u) => u.role === "seller").length,
    admin: users.filter((u) => u.role === "admin").length,
  };

  return (
    <DashboardShell role="System Admin" sidebarItems={adminSidebarItems}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900">User Management</h1>
          <p className="text-slate-500 font-medium mt-1">View, manage and moderate all platform users.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "buyer", "seller", "admin"] as const).map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition ${roleFilter === r ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-500 hover:border-slate-400"}`}>
              {r} <span className="opacity-60">({counts[r as keyof typeof counts] ?? filtered.length})</span>
            </button>
          ))}
        </div>
      </div>

      {owner ? (
        <form onSubmit={giveRoleByEmail} className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Give someone a role</h2>
          <p className="mt-1 text-sm text-slate-500">They need an account on the website first. You can also change a role in the list below.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <input type="email" required aria-label="Account email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Their account email" className="h-11 min-w-[220px] flex-1 rounded-xl border border-slate-200 px-4 text-sm" />
            <select aria-label="Role to give" value={emailRole} onChange={(e) => setEmailRole(e.target.value as GivenRole)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold">
              {(["admin", "seller", "buyer"] as const).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
            <button disabled={loading} className="h-11 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white disabled:opacity-50">Give role</button>
          </div>
        </form>
      ) : <p className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Only the owner account can change roles or manage other admins.</p>}

      {/* Search + status filter */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <i className="fas fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "pending", "suspended"] as const).map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition ${statusFilter === s ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-500 hover:border-slate-400"}`}>
              {s}
            </button>
          ))}
        </div>
        <span className="text-sm text-slate-400 font-semibold self-center">{filtered.length} users</span>
      </div>

      <div className="flex gap-6">
        {/* Table */}
        <div className="flex-1 min-w-0 bg-white rounded-3xl border border-slate-200 overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-100">
                {["User", "Role", "District", "Status", "Activity", "Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-wider first:pl-6 last:pr-6">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => setSelected(user)}
                  className={`hover:bg-slate-50 cursor-pointer transition ${selected?.id === user.id ? "bg-slate-50" : ""}`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 grid place-items-center font-black text-slate-600 text-sm shrink-0">
                        {user.name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm flex items-center gap-1">
                          {user.name}
                          {user.verified && <i className="fas fa-circle-check text-emerald-500 text-[10px]" />}
                        </div>
                        <div className="text-[11px] text-slate-400">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {canChangeRole(user) ? (
                      <select aria-label={`Role for ${user.name}`} value={user.role} onClick={(e) => e.stopPropagation()} onChange={(e) => askRole(user, e.target.value as GivenRole)}
                        className={`h-9 rounded-lg border px-2 text-xs font-bold ${ROLE_STYLE[user.role]}`}>
                        {(["buyer", "seller", "admin"] as const).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                    ) : <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${ROLE_STYLE[user.role]}`}>{ROLE_LABEL[user.role]}</span>}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600 font-semibold">{user.district}</td>
                  <td className="px-5 py-4">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full capitalize ${STATUS_STYLE[user.status]}`}>{user.status}</span>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-500">
                    {user.role === "buyer" ? `${user.orders} bookings` : user.role === "seller" ? `${user.orders} orders` : "Admin"}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        disabled={!canSuspend(user)}
                        aria-label={`${user.status === "suspended" ? "Reactivate" : "Suspend"} ${user.name}`}
                        onClick={() => toggleSuspend(user.id)}
                        className={`w-8 h-8 rounded-lg grid place-items-center transition text-xs disabled:opacity-30 disabled:pointer-events-none ${user.status === "suspended" ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white" : "bg-rose-50 text-rose-500 hover:bg-rose-600 hover:text-white"}`}
                        title={user.status === "suspended" ? "Reactivate" : "Suspend"}
                      >
                        <i className={`fas ${user.status === "suspended" ? "fa-lock-open" : "fa-ban"}`} />
                      </button>
                      <button
                        onClick={() => setSelected(user)}
                        aria-label={`View ${user.name}`}
                        className="hidden w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-900 hover:text-white transition xl:grid place-items-center text-xs"
                      >
                        <i className="fas fa-eye" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && (
            <div className="text-center py-16 text-slate-400">
              <i className="fas fa-spinner fa-spin text-2xl mb-3 block" />
              <div className="font-bold">Loading users…</div>
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <i className="fas fa-users text-3xl mb-3 block opacity-30" />
              <div className="font-bold">
                {users.length === 0 ? "No users have registered yet" : "No users match your search"}
              </div>
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-72 shrink-0 hidden xl:block">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-soft p-6 sticky top-28">
              <div className="flex items-start justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 grid place-items-center font-black text-slate-600 text-xl">
                  {selected.name[0]}
                </div>
                <button onClick={() => setSelected(null)} className="w-7 h-7 rounded-full bg-slate-100 grid place-items-center hover:bg-slate-200 transition">
                  <i className="fas fa-xmark text-xs text-slate-500" />
                </button>
              </div>
              <div className="mb-1 flex items-center gap-2">
                <div className="font-black text-slate-900">{selected.name}</div>
                {selected.verified && <i className="fas fa-circle-check text-emerald-500 text-sm" />}
              </div>
              <div className="text-xs text-slate-400 mb-4">{selected.email}</div>

              <div className="space-y-2 text-sm mb-5">
                {[
                  { label: "Role", val: ROLE_LABEL[selected.role] },
                  { label: "Phone", val: selected.phone },
                  { label: "District", val: selected.district },
                  { label: "Status", val: selected.status },
                  { label: "Joined", val: selected.joinedAt },
                  { label: selected.role === "seller" ? "Total Orders" : "Bookings", val: selected.orders },
                  ...(selected.role === "buyer" ? [{ label: "Total Spent", val: `Rs. ${(selected.spent ?? 0).toLocaleString()}` }] : []),
                  ...(selected.role === "seller" ? [{ label: "Total Earned", val: `Rs. ${(selected.earned ?? 0).toLocaleString()}` }] : []),
                ].map((r) => (
                  <div key={r.label} className="flex justify-between border-b border-slate-50 pb-1.5 last:border-0">
                    <span className="text-slate-400 font-semibold">{r.label}</span>
                    <span className="font-bold text-slate-900 capitalize">{r.val}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <button
                  disabled={!canSuspend(selected)}
                  onClick={() => toggleSuspend(selected.id)}
                  className={`w-full disabled:opacity-40 py-2.5 rounded-xl text-sm font-bold transition ${selected.status === "suspended" ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-rose-600 text-white hover:bg-rose-700"}`}
                >
                  <i className={`fas ${selected.status === "suspended" ? "fa-lock-open" : "fa-ban"} mr-1.5`} />
                  {selected.status === "suspended" ? "Reactivate Account" : "Suspend Account"}
                </button>
                <button
                  onClick={() => { window.location.href = "mailto:" + encodeURIComponent(selected.email); }}
                  className="w-full py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                >
                  <i className="fas fa-envelope mr-1.5" /> Send Email
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={!!pending}
        title={pending ? `Make ${pending.user.name} ${pending.role === "admin" ? "an admin" : `a ${pending.role}`}?` : ""}
        body={pending ? `${pending.user.email}. ${ROLE_EFFECT[pending.role]}${pending.user.role === "seller" ? " As they are a seller now, they will no longer be able to edit their services." : ""}` : ""}
        confirm="Change role"
        onConfirm={saveRole}
        onClose={() => setPending(null)}
      />
    </DashboardShell>
  );
}
