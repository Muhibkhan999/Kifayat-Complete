import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { PageShell, PageHeader } from "@/components/landing/PageShell";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiOrder } from "@/lib/api";
import { useAuth } from "@/lib/auth-store";
import { Package, ArrowUpRight } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-warning/20 text-warning",
  confirmed: "bg-info/20 text-info",
  shipped: "bg-brass/20 text-brass",
  delivered: "bg-success/20 text-success",
  cancelled: "bg-destructive/20 text-destructive",
};

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => { if (!loading && !user) navigate("/auth"); }, [loading, user, navigate]);

  const { data, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => api.get<{ orders: ApiOrder[] }>("/orders/my"),
    enabled: !!user,
  });

  const orders = data?.orders || [];

  return (
    <PageShell>
      <PageHeader title="My orders" subtitle="Your order history and tracking."
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Account", to: "/account" }, { label: "Orders" }]} />
      <section className="max-w-4xl mx-auto px-4 py-10">
        {isLoading ? (
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => (<div key={i} className="h-24 bg-paper animate-pulse" />))}</div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-coal/15">
            <Package className="size-10 mx-auto text-coal/30 mb-4" strokeWidth={1.2} />
            <p className="text-muted-foreground mb-6">No orders yet.</p>
            <Link href="/products" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-6 py-3 hover:bg-brass hover:text-coal transition">
              Discover the edit <ArrowUpRight className="size-4" strokeWidth={1.5} />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <div key={o._id} className="bg-card border border-border p-5 lg:p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="eyebrow text-coal/50 mb-1">Order #{o._id.slice(-8).toUpperCase()}</p>
                    <p className="text-sm text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                  <div className="text-right">
                    <span className={`eyebrow px-2 py-1 rounded-full ${STATUS_COLORS[o.status] || ""}`}>{o.status}</span>
                    <p className="font-display italic text-lg mt-1">Rs {o.totalAmount.toLocaleString()}</p>
                  </div>
                </div>
                <ul className="space-y-2">
                  {o.items.map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm">
                      <span className="font-mono text-coal/40">×{item.quantity}</span>
                      <span className="flex-1 text-coal/80">{item.name}</span>
                      <span className="font-mono">Rs {(item.price * item.quantity).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
