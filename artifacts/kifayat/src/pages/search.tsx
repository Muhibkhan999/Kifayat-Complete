import { useState } from "react";
import { useLocation, Link } from "wouter";
import { PageShell } from "@/components/landing/PageShell";
import { Search as SearchIcon, ArrowUpRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiProduct } from "@/lib/api";
import { resolveImage } from "@/lib/product-image-map";
import { ProductCard } from "@/components/shop/ProductCard";

export default function SearchPage() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.includes("?") ? location.split("?")[1] : "");
  const [query, setQuery] = useState(params.get("q") || "");
  const [submitted, setSubmitted] = useState(params.get("q") || "");
  const [, navigate] = useLocation();

  const { data, isFetching } = useQuery({
    queryKey: ["search", submitted],
    queryFn: () => api.get<{ products: ApiProduct[]; total: number }>(`/products?search=${encodeURIComponent(submitted)}&limit=24`),
    enabled: submitted.length > 0,
    staleTime: 30_000,
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(query.trim());
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  const results = data?.products || [];

  return (
    <PageShell>
      <section className="bg-coal text-bone py-16 lg:py-20">
        <div className="max-w-[1600px] mx-auto px-5 lg:px-10">
          <p className="eyebrow text-bone/50 mb-4">§ Search the catalogue</p>
          <form onSubmit={submit} className="flex items-center gap-4 border-b-2 border-bone/30 pb-4 focus-within:border-brass transition max-w-2xl">
            <SearchIcon className="size-5 text-bone/50 shrink-0" strokeWidth={1.4} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What are you looking for?"
              className="flex-1 bg-transparent text-xl text-bone outline-none placeholder:text-bone/30"
            />
            <button type="submit" className="eyebrow text-brass hover:text-bone transition">
              Search →
            </button>
          </form>
        </div>
      </section>

      <section className="max-w-[1600px] mx-auto px-5 lg:px-10 py-10">
        {isFetching ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="aspect-[3/4] bg-paper animate-pulse" />))}
          </div>
        ) : submitted && results.length === 0 ? (
          <div className="text-center py-20">
            <p className="font-display italic text-3xl mb-4">No results for &ldquo;{submitted}&rdquo;</p>
            <p className="text-muted-foreground mb-8">Try a different search or browse the full catalogue.</p>
            <Link href="/products" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-6 py-3 hover:bg-brass hover:text-coal transition">
              Browse all <ArrowUpRight className="size-4" strokeWidth={1.5} />
            </Link>
          </div>
        ) : results.length > 0 ? (
          <>
            <p className="eyebrow text-coal/50 mb-8">{results.length} results for &ldquo;{submitted}&rdquo;</p>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8">
              {results.map((p, i) => (
                <ProductCard key={p._id} index={i} p={{ slug: p.slug || p._id, name: p.name, brand: p.category, price: p.retailPrice, image: resolveImage(p.imageUrl, p.slug) }} />
              ))}
            </div>
          </>
        ) : !submitted ? (
          <div className="text-center py-20 text-muted-foreground">
            <SearchIcon className="size-8 mx-auto mb-4 text-coal/30" strokeWidth={1.2} />
            <p>Start typing to search our catalogue.</p>
          </div>
        ) : null}
      </section>
    </PageShell>
  );
}
