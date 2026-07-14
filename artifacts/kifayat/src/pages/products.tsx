import { Link } from "wouter";
import { PageShell, PageHeader } from "@/components/landing/PageShell";
import { ProductCard } from "@/components/shop/ProductCard";
import { products as seedProducts } from "@/lib/shop-data";
import { useCategories } from "@/hooks/use-categories";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiProduct } from "@/lib/api";
import { resolveImage } from "@/lib/product-image-map";

const sorts = [
  { id: "popular", label: "Most popular" },
  { id: "createdAt", label: "Newest" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
];

export default function ProductsPage() {
  const [selectedCats, setCats] = useState<string[]>([]);
  const [sort, setSort] = useState("popular");
  const [open, setOpen] = useState(false);
  const { data: catData } = useCategories();
  const categories = catData ?? [];

  const { data, isLoading } = useQuery({
    queryKey: ["products", "all", sort, selectedCats],
    queryFn: () => {
      const catParam = selectedCats.length === 1 ? `&category=${encodeURIComponent(selectedCats[0])}` : "";
      return api.get<{ products: ApiProduct[]; total: number }>(`/products?limit=48&sort=${sort}${catParam}`);
    },
    staleTime: 60_000,
  });

  const apiProducts = data?.products ?? [];

  const displayProducts = apiProducts.length > 0
    ? apiProducts.map((p) => ({
        slug: p.slug || p._id,
        name: p.name,
        brand: p.category,
        price: p.retailPrice,
        image: resolveImage(p.imageUrl, p.slug),
      }))
    : seedProducts
        .filter((p) => selectedCats.length === 0 || selectedCats.includes(p.category))
        .sort((a, b) =>
          sort === "price_asc" ? a.price - b.price :
          sort === "price_desc" ? b.price - a.price :
          sort === "popular" ? b.reviews - a.reviews : 0
        )
        .map((p) => ({ slug: p.slug, name: p.name, brand: p.brand, price: p.price, oldPrice: p.oldPrice, image: p.image, badge: p.badge }));

  const toggleCat = (catName: string) =>
    setCats((cs) => cs.includes(catName) ? cs.filter((c) => c !== catName) : [...cs, catName]);

  const Filters = (
    <aside className="space-y-6">
      <div>
        <h3 className="font-display italic text-2xl mb-4">Category</h3>
        <ul className="space-y-2 text-sm">
          {categories.map((c) => (
            <li key={c._id}>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={selectedCats.includes(c.name)} onChange={() => toggleCat(c.name)} className="size-4 accent-[color:var(--color-primary)]" />
                <span>{c.name}</span>
                <span className="ml-auto eyebrow text-coal/40">{c.productCount || ""}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );

  return (
    <PageShell>
      <PageHeader title="All products" subtitle="Honest prices on the things you actually want."
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Products" }]} />

      <section className="max-w-[1600px] mx-auto px-5 lg:px-10 py-10 grid lg:grid-cols-[260px_1fr] gap-10">
        <div className="hidden lg:block">{Filters}</div>

        <div>
          <div className="flex items-center justify-between gap-3 mb-8">
            <button onClick={() => setOpen(true)} className="lg:hidden inline-flex items-center gap-2 h-10 px-4 border border-coal/15 eyebrow">
              <SlidersHorizontal className="size-4" /> Filters
            </button>
            <p className="text-sm text-muted-foreground hidden sm:block">
              {isLoading ? "Loading…" : `${displayProducts.length} products`}
            </p>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 px-3 border border-coal/15 bg-background text-sm outline-none">
              {sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-[3/4] bg-paper animate-pulse" />)}
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-coal/15">
              <p className="text-muted-foreground">No products found.</p>
              <button onClick={() => setCats([])} className="mt-3 text-coal text-sm eyebrow underline">Reset filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {displayProducts.map((p, i) => <ProductCard key={p.slug} p={p} index={i} />)}
            </div>
          )}
        </div>
      </section>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-coal/40" onClick={() => setOpen(false)}>
          <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[85vw] bg-bone p-6 overflow-y-auto" onClick={(e) => e.stopPropagation()} data-lenis-prevent>
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-display italic text-2xl">Filters</h2>
              <button onClick={() => setOpen(false)}><X className="size-5" /></button>
            </div>
            {Filters}
            <button onClick={() => setOpen(false)} className="w-full mt-6 h-11 bg-coal text-bone eyebrow">Show results</button>
          </div>
        </div>
      )}
    </PageShell>
  );
}
