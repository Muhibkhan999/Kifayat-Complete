import { Link } from "wouter";
import { PageShell } from "@/components/landing/PageShell";
import { Minus, Plus, Trash2, ShoppingBag, ArrowUpRight, Truck, ShieldCheck, Lock } from "lucide-react";
import { useCart, cart, cartTotals } from "@/lib/cart-store";

function EmptyCart() {
  return (
    <section className="max-w-2xl mx-auto px-5 py-32 text-center">
      <ShoppingBag className="size-10 mx-auto text-coal/30 mb-6" strokeWidth={1.2} />
      <h2 className="font-display italic text-4xl lg:text-5xl mb-4">Your bag is empty.</h2>
      <p className="text-coal/60 mb-10">Start with something from the edit.</p>
      <Link href="/products" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-6 py-4 hover:bg-brass hover:text-coal transition">
        Browse the edit <ArrowUpRight className="size-4" strokeWidth={1.5} />
      </Link>
    </section>
  );
}

export default function CartPage() {
  const items = useCart();
  const { subtotal, shipping, total, count } = cartTotals(items);

  return (
    <PageShell>
      <section className="bg-coal text-bone">
        <div className="max-w-[1600px] mx-auto px-5 lg:px-10 pt-12 lg:pt-20 pb-16 lg:pb-24">
          <div className="flex items-center justify-between eyebrow text-bone/60 mb-10">
            <span className="flex items-center gap-3"><span className="h-px w-8 bg-bone/40" /> Chapter 04 · The Bag</span>
            <span className="hidden sm:inline">{count} {count === 1 ? "object" : "objects"}</span>
          </div>
          <h1 className="font-display italic text-6xl sm:text-7xl lg:text-[8.5rem] leading-[0.85]">
            Your<br />selection<span className="text-brass">.</span>
          </h1>
        </div>
      </section>

      {items.length === 0 ? (
        <EmptyCart />
      ) : (
        <section className="max-w-[1600px] mx-auto px-5 lg:px-10 py-16 lg:py-24">
          <div className="grid lg:grid-cols-[1fr_400px] gap-12 lg:gap-20">
            <div>
              <div className="hidden md:grid grid-cols-[72px_1fr_120px_120px_40px] gap-4 px-2 pb-4 mb-2 border-b border-coal/15 eyebrow text-muted-foreground">
                <span></span><span>Object</span><span>Qty</span><span className="text-right">Total</span><span></span>
              </div>
              <ul className="divide-y divide-coal/10">
                {items.map((item, idx) => (
                  <li key={item.slug} className="flex md:grid md:grid-cols-[72px_1fr_120px_120px_40px] gap-4 items-start md:items-center py-6">
                    <div className="size-16 md:size-14 bg-paper overflow-hidden shrink-0">
                      <img src={item.image} alt={item.name} className="size-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="eyebrow text-muted-foreground">N° {String(idx + 1).padStart(2, "0")}{item.brand ? ` · ${item.brand}` : ""}</p>
                      <Link href={`/products/${item.slug}`} className="font-display italic text-lg leading-tight line-clamp-2 hover:text-brass transition">{item.name}</Link>
                      <p className="font-mono text-xs text-muted-foreground mt-1">Rs {item.price.toLocaleString()} each</p>
                    </div>
                    <div className="flex items-center gap-2 border border-coal/15 w-fit md:mx-auto">
                      <button onClick={() => cart.updateQty(item.slug, item.qty - 1)} className="size-9 grid place-items-center hover:bg-coal hover:text-bone transition"><Minus className="size-3" strokeWidth={1.5} /></button>
                      <span className="w-8 text-center font-mono text-sm">{item.qty}</span>
                      <button onClick={() => cart.updateQty(item.slug, item.qty + 1)} className="size-9 grid place-items-center hover:bg-coal hover:text-bone transition"><Plus className="size-3" strokeWidth={1.5} /></button>
                    </div>
                    <p className="font-display text-right hidden md:block">Rs {(item.price * item.qty).toLocaleString()}</p>
                    <button onClick={() => cart.remove(item.slug)} aria-label="Remove" className="size-9 grid place-items-center text-coal/40 hover:text-coal transition md:mx-auto">
                      <Trash2 className="size-4" strokeWidth={1.4} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:sticky lg:top-24 space-y-6">
              <div className="bg-paper border border-coal/10 p-6 space-y-4">
                <p className="eyebrow text-coal/50 mb-2">§ Order summary</p>
                <div className="flex justify-between text-sm"><span>Subtotal</span><span>Rs {subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-sm"><span>Shipping</span><span>{shipping === 0 ? "Free" : `Rs ${shipping.toLocaleString()}`}</span></div>
                {shipping > 0 && <p className="eyebrow text-coal/40 text-[9px]">Free delivery on orders over Rs 2,500</p>}
                <div className="border-t border-coal/10 pt-4 flex justify-between font-display italic text-2xl">
                  <span>Total</span><span>Rs {total.toLocaleString()}</span>
                </div>
                <Link href="/checkout" className="block w-full h-14 bg-coal text-bone eyebrow flex items-center justify-center gap-3 hover:bg-brass hover:text-coal transition">
                  Proceed to checkout <ArrowUpRight className="size-4" strokeWidth={1.5} />
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                {[{ icon: Truck, text: "Free over Rs 2,500" }, { icon: ShieldCheck, text: "Authentic" }, { icon: Lock, text: "Secure checkout" }].map(({ icon: Icon, text }) => (
                  <div key={text} className="space-y-2">
                    <Icon className="size-4 mx-auto text-brass" strokeWidth={1.4} />
                    <p className="eyebrow text-coal/50 text-[9px]">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
