import { Link, useLocation } from "wouter";
import { Search, ShoppingBag, Menu, User, LogOut, ShieldCheck, X, Star } from "lucide-react";
import { uiStore } from "@/lib/ui-store";
import { useAuth, signOut } from "@/lib/auth-store";
import { useCart, cartTotals } from "@/lib/cart-store";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [, navigate] = useLocation();
  const { data, isLoading } = useQuery({
    queryKey: ["search-suggest", q],
    queryFn: () => api.get<{ queries: string[]; products: Array<{ slug: string; name: string; imageUrl: string; retailPrice: number; category: string }> }>(`/products?search=${encodeURIComponent(q)}&limit=4`),
    enabled: q.length > 1,
    staleTime: 10_000,
  });

  function go(term: string) {
    onClose();
    navigate(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <div className="fixed inset-0 z-[90] bg-bone/95 backdrop-blur-xl flex flex-col" onClick={onClose}>
      <div className="max-w-2xl mx-auto w-full px-5 pt-20 lg:pt-28" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-4 border-b-2 border-coal pb-4">
          <Search className="size-5 shrink-0 text-coal/50" strokeWidth={1.4} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && q.trim()) go(q.trim()); if (e.key === "Escape") onClose(); }}
            placeholder="Search for anything…"
            className="flex-1 bg-transparent text-xl outline-none placeholder:text-coal/30"
          />
          <button onClick={onClose} className="size-9 grid place-items-center hover:bg-coal/10 rounded-full transition"><X className="size-5" strokeWidth={1.4} /></button>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <p className="text-sm text-coal/50">Searching…</p>
          ) : data?.products?.length ? (
            <div>
              <p className="eyebrow text-coal/40 mb-3">Products</p>
              <ul className="space-y-1">
                {data.products.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/products/${p.slug}`} onClick={onClose} className="flex items-center gap-3 py-2 px-3 hover:bg-paper transition">
                      <div className="size-10 bg-paper" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{p.name}</p>
                        <p className="eyebrow text-coal/40 text-[10px]">{p.category} · Rs {Number(p.retailPrice).toLocaleString()}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : q.length > 1 ? (
            <p className="mt-5 text-sm text-coal/50">No results. Press Enter to search anyway.</p>
          ) : (
            <p className="mt-5 text-sm text-coal/50 flex items-center gap-2"><Star className="size-3.5 text-brass" strokeWidth={1.4} /> Start typing to see results.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const { user } = useAuth();
  const items = useCart();
  const { count } = cartTotals(items);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    function click(e: MouseEvent) {
      if (open && ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("mousedown", click);
    return () => window.removeEventListener("mousedown", click);
  }, [open]);

  return (
    <>
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      <header className="sticky top-0 z-50">
        <div className="bg-coal text-bone">
          <div className="max-w-[1600px] mx-auto px-5 lg:px-10 h-9 flex items-center justify-between eyebrow">
            <span className="hidden sm:inline opacity-80">Pakistan-wide dispatch · Free over Rs 2,500</span>
            <span className="sm:hidden opacity-80">Free over Rs 2,500</span>
            <div className="flex items-center gap-5 opacity-80">
              <Link href="/account/orders" className="hover:opacity-100 transition link-draw">Track</Link>
              <span className="hidden sm:inline">EN · PKR</span>
              <Link href="/contact" className="hover:opacity-100 transition link-draw">Help</Link>
            </div>
          </div>
        </div>

        <div className="bg-bone/85 backdrop-blur-xl border-b border-coal/8">
          <div className="max-w-[1600px] mx-auto px-5 lg:px-10 h-16 lg:h-20 grid grid-cols-[1fr_auto_1fr] items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => uiStore.toggleDrawer()}
                className="group flex items-center gap-3 -ml-1 p-1 eyebrow text-coal/70 hover:text-coal transition"
                aria-label="Open menu"
              >
                <Menu className="size-5" strokeWidth={1.2} />
                <span className="hidden sm:inline link-draw">Index</span>
              </button>
            </div>

            <Link href="/" className="font-display italic text-3xl lg:text-4xl tracking-tight leading-none text-center">
              Kifayat<span className="text-brass">.</span>
            </Link>

            <div className="flex items-center justify-end gap-5 lg:gap-6">
              <button onClick={() => setSearchOpen(true)} aria-label="Search" className="p-1 hover:text-brass transition">
                <Search className="size-5" strokeWidth={1.2} />
              </button>

              <div ref={ref} className="relative">
                <button onClick={() => setOpen((o) => !o)} aria-label="Account" className="p-1 hover:text-brass transition">
                  <User className="size-5" strokeWidth={1.2} />
                </button>
                {open && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-bone border border-coal/15 shadow-lg z-50 py-2">
                    {user ? (
                      <>
                        <div className="px-4 py-3 border-b border-coal/10">
                          <p className="eyebrow text-muted-foreground">Signed in as</p>
                          <p className="font-display italic text-base truncate mt-0.5">{user.email}</p>
                        </div>
                        <Link href="/account/orders" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-paper transition">My orders</Link>
                        <Link href="/account" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-paper transition">Account settings</Link>
                        {user.role === "admin" && (
                          <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-paper transition text-brass">
                            <ShieldCheck className="size-3.5" strokeWidth={1.5} /> Admin dashboard
                          </Link>
                        )}
                        <button
                          onClick={async () => { setOpen(false); await signOut(); navigate("/"); }}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-paper transition flex items-center gap-2 text-muted-foreground"
                        >
                          <LogOut className="size-3.5" strokeWidth={1.5} /> Sign out
                        </button>
                      </>
                    ) : (
                      <>
                        <Link href="/auth" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm font-medium hover:bg-paper transition">Sign in</Link>
                        <Link href="/register" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-paper transition text-muted-foreground">Create account</Link>
                      </>
                    )}
                  </div>
                )}
              </div>

              <Link href="/cart" className="relative p-1 hover:text-brass transition" aria-label="Cart">
                <ShoppingBag className="size-5" strokeWidth={1.2} />
                {count > 0 && (
                  <span className="absolute -top-1 -right-1 size-4 rounded-full bg-brass text-coal eyebrow flex items-center justify-center text-[9px]">
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
