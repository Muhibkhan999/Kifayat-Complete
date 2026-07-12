import { useState } from "react";
import { useLocation, Link } from "wouter";
import { PageShell } from "@/components/landing/PageShell";
import { useCart, cart, cartTotals } from "@/lib/cart-store";
import { useAuth } from "@/lib/auth-store";
import { api } from "@/lib/api";
import { ArrowUpRight, CheckCircle } from "lucide-react";
import { toast } from "sonner";

function Field({ label, value, onChange, type = "text", required = true, placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <label className="block">
      <span className="eyebrow text-muted-foreground mb-2 block">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} type={type} required={required} placeholder={placeholder}
        className="w-full h-12 px-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
    </label>
  );
}

function Confirmed({ orderId, total }: { orderId: string; total: number }) {
  return (
    <PageShell>
      <div className="max-w-2xl mx-auto px-5 py-32 text-center">
        <CheckCircle className="size-12 mx-auto text-brass mb-6" strokeWidth={1.2} />
        <p className="eyebrow text-coal/50 mb-4">§ Order confirmed</p>
        <h1 className="font-display italic text-5xl lg:text-7xl leading-[0.9] mb-4">
          Thank you<span className="text-brass">.</span>
        </h1>
        <p className="text-coal/60 mb-2">Order #{orderId.slice(-8).toUpperCase()}</p>
        <p className="text-coal/60 mb-10">Total: Rs {total.toLocaleString()}</p>
        <p className="text-sm text-coal/50 mb-10">We'll send a confirmation to your email. Expect delivery in 2–5 business days.</p>
        <div className="flex gap-4 justify-center">
          <Link href="/account/orders" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-6 py-3 hover:bg-brass hover:text-coal transition">
            Track order <ArrowUpRight className="size-4" strokeWidth={1.5} />
          </Link>
          <Link href="/products" className="inline-flex items-center gap-2 border border-coal/15 eyebrow px-6 py-3 hover:bg-coal hover:text-bone transition">
            Continue shopping
          </Link>
        </div>
      </div>
    </PageShell>
  );
}

export default function CheckoutPage() {
  const items = useCart();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<{ orderId: string; total: number } | null>(null);

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState("");
  const [phone2, setPhone2] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [shpType, setShpType] = useState("Regular");
  const [courier, setCourier] = useState("TCS");
  const [payment, setPayment] = useState<"cod" | "ap">("cod");

  const { subtotal, shipping, total } = cartTotals(items);

  if (confirmed) return <Confirmed orderId={confirmed.orderId} total={confirmed.total} />;

  if (items.length === 0) {
    return (
      <PageShell>
        <div className="max-w-xl mx-auto px-5 py-32 text-center">
          <h1 className="font-display italic text-5xl mb-6">Nothing to check out.</h1>
          <Link href="/products" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-6 py-4 hover:bg-brass hover:text-coal transition">Browse the edit <ArrowUpRight className="size-4" strokeWidth={1.5} /></Link>
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <div className="max-w-xl mx-auto px-5 py-32 text-center">
          <h1 className="font-display italic text-5xl mb-6">Sign in to checkout.</h1>
          <Link href="/auth" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-6 py-4 hover:bg-brass hover:text-coal transition">Sign in <ArrowUpRight className="size-4" strokeWidth={1.5} /></Link>
        </div>
      </PageShell>
    );
  }

  async function place(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await api.post<{ success: boolean; order: { _id: string; totalAmount: number } }>("/orders", {
        items: items.map((i) => ({ _id: i._id || i.slug, quantity: i.qty })),
        shippingDetails: { name, address, shpType, courierCompany: courier, courierCity: city, phoneNumber: phone, phoneNumber2: phone2, shipping: payment, allowToOpen: "" },
      });
      cart.clear();
      setConfirmed({ orderId: res.order._id, total: res.order.totalAmount });
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Failed to place order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="max-w-[1400px] mx-auto px-5 lg:px-10 py-12 grid lg:grid-cols-[1fr_420px] gap-12 lg:gap-20">
        <div>
          <p className="eyebrow text-coal/50 mb-4">§ Shipping details</p>
          <h1 className="font-display italic text-4xl lg:text-5xl mb-10">Checkout<span className="text-brass">.</span></h1>
          <form onSubmit={place} className="space-y-5">
            <Field label="Full name" value={name} onChange={setName} placeholder="Hira Naqvi" />
            <Field label="Phone number" value={phone} onChange={setPhone} type="tel" placeholder="0300 1234567" />
            <Field label="Alternate phone (optional)" value={phone2} onChange={setPhone2} type="tel" required={false} placeholder="Optional" />
            <Field label="Address" value={address} onChange={setAddress} placeholder="Street, Block, Area" />
            <Field label="City" value={city} onChange={setCity} placeholder="Karachi" />

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="eyebrow text-muted-foreground mb-2 block">Shipment type</span>
                <select value={shpType} onChange={(e) => setShpType(e.target.value)} className="w-full h-12 px-4 bg-bone border border-coal/15 text-sm outline-none">
                  <option>Regular</option><option>Bulky</option>
                </select>
              </label>
              <label className="block">
                <span className="eyebrow text-muted-foreground mb-2 block">Courier</span>
                <select value={courier} onChange={(e) => setCourier(e.target.value)} className="w-full h-12 px-4 bg-bone border border-coal/15 text-sm outline-none">
                  <option>TCS</option><option>Leopards</option><option>PostEx</option><option>M&P</option><option>Daewoo</option>
                </select>
              </label>
            </div>

            <div>
              <span className="eyebrow text-muted-foreground mb-3 block">Payment method</span>
              <div className="grid grid-cols-2 gap-3">
                {[{ v: "cod" as const, l: "Cash on Delivery" }, { v: "ap" as const, l: "Advance Payment" }].map(({ v, l }) => (
                  <label key={v} className={`flex items-center gap-3 h-12 px-4 border cursor-pointer transition ${payment === v ? "border-coal bg-coal text-bone" : "border-coal/15 hover:border-coal"}`}>
                    <input type="radio" name="payment" value={v} checked={payment === v} onChange={() => setPayment(v)} className="sr-only" />
                    <span className="text-sm">{l}</span>
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" disabled={busy} className="w-full h-14 bg-coal text-bone eyebrow hover:bg-brass hover:text-coal transition disabled:opacity-60 flex items-center justify-center gap-3 mt-4">
              {busy ? "Placing order…" : `Place order — Rs ${total.toLocaleString()}`} <ArrowUpRight className="size-4" strokeWidth={1.5} />
            </button>
          </form>
        </div>

        <div className="lg:sticky lg:top-24 h-fit space-y-4">
          <p className="eyebrow text-coal/50 mb-4">§ Your selection</p>
          <ul className="divide-y divide-coal/10">
            {items.map((i) => (
              <li key={i.slug} className="flex gap-4 py-4">
                <div className="size-14 bg-paper overflow-hidden shrink-0">
                  <img src={i.image} alt={i.name} className="size-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display italic line-clamp-1">{i.name}</p>
                  <p className="eyebrow text-coal/40">× {i.qty}</p>
                </div>
                <p className="font-mono text-sm shrink-0">Rs {(i.price * i.qty).toLocaleString()}</p>
              </li>
            ))}
          </ul>
          <div className="border-t border-coal/10 pt-4 space-y-2">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>Rs {subtotal.toLocaleString()}</span></div>
            <div className="flex justify-between text-sm"><span>Shipping</span><span>{shipping === 0 ? "Free" : `Rs ${shipping.toLocaleString()}`}</span></div>
            <div className="flex justify-between font-display italic text-xl pt-2 border-t border-coal/10"><span>Total</span><span>Rs {total.toLocaleString()}</span></div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
