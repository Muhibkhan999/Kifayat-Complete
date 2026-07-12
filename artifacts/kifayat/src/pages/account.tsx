import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { PageShell, PageHeader } from "@/components/landing/PageShell";
import { User, Package, LogOut, Star } from "lucide-react";
import { useAuth, signOut } from "@/lib/auth-store";
import { api } from "@/lib/api";
import { toast } from "sonner";

const nav = [
  { to: "/account", label: "Profile", icon: User, exact: true },
  { to: "/account/orders", label: "Orders", icon: Package },
  { to: "/account/reviews", label: "Reviews", icon: Star },
];

export default function AccountPage() {
  const [path] = useLocation();
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <PageShell>
        <section className="max-w-7xl mx-auto px-4 py-24 eyebrow text-muted-foreground">
          {loading ? "Checking session…" : "Redirecting…"}
        </section>
      </PageShell>
    );
  }

  const isProfile = path === "/account";

  return (
    <PageShell>
      <PageHeader title="My account" subtitle="Manage your profile and orders."
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Account" }]} />
      <section className="max-w-7xl mx-auto px-4 py-10 grid lg:grid-cols-[260px_1fr] gap-8">
        <aside className="bg-card border border-border rounded-sm p-3 h-fit">
          <nav className="space-y-1">
            {nav.map(({ to, label, icon: Icon, exact }) => {
              const active = exact ? path === to : path.startsWith(to);
              return (
                <Link key={to} href={to} className={`flex items-center gap-3 px-3.5 h-11 rounded-sm text-sm transition ${active ? "bg-primary-soft text-primary-dark font-semibold" : "hover:bg-secondary text-foreground"}`}>
                  <Icon className="size-4" /> {label}
                </Link>
              );
            })}
            <button onClick={async () => { await signOut(); navigate("/"); }}
              className="w-full flex items-center gap-3 px-3.5 h-11 rounded-sm text-sm hover:bg-secondary text-muted-foreground">
              <LogOut className="size-4" /> Sign out
            </button>
          </nav>
        </aside>
        <div>
          {isProfile ? <ProfileView user={user} /> : null}
        </div>
      </section>
    </PageShell>
  );
}

function ProfileView({ user }: { user: { name: string; email: string; gender: string; role: string } }) {
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/auth/profile", { name });
      toast.success("Profile updated.");
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Failed to update.");
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <p className="eyebrow text-coal/50 mb-1">§ Profile</p>
        <h2 className="font-display italic text-3xl">{user.name}<span className="text-brass">.</span></h2>
        <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
      </div>
      <form onSubmit={save} className="space-y-4">
        <label className="block">
          <span className="eyebrow text-muted-foreground mb-2 block">Display name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} type="text" required className="w-full h-12 px-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
        </label>
        <label className="block">
          <span className="eyebrow text-muted-foreground mb-2 block">Email</span>
          <input value={user.email} readOnly className="w-full h-12 px-4 bg-paper border border-coal/10 text-sm text-coal/50 cursor-not-allowed" />
        </label>
        <label className="block">
          <span className="eyebrow text-muted-foreground mb-2 block">Role</span>
          <input value={user.role} readOnly className="w-full h-12 px-4 bg-paper border border-coal/10 text-sm text-coal/50 cursor-not-allowed capitalize" />
        </label>
        <button type="submit" disabled={saving} className="eyebrow bg-coal text-bone px-6 py-3 hover:bg-brass hover:text-coal transition disabled:opacity-60">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}
