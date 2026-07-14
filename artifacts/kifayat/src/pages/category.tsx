import { Link } from "wouter";
import { PageShell, PageHeader } from "@/components/landing/PageShell";
import { ProductCard } from "@/components/shop/ProductCard";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiProduct } from "@/lib/api";
import { resolveImage } from "@/lib/product-image-map";
import { useCategories } from "@/hooks/use-categories";
import { Package } from "lucide-react";

export default function CategoryPage({ slug }: { slug: string }) {
  // Look up category from API categories
  const { data: catData } = useCategories();
  const cat = catData?.find((c) => c.slug === slug);

  // Fetch products in this category from API
  const { data, isLoading } = useQuery({
    queryKey: ["products", "category", slug],
    queryFn: () =>
      api.get<{ products: ApiProduct[]; total: number }>(
        `/products?limit=48&sort=popular&category=${encodeURIComponent(cat?.name || slug)}`
      ),
    staleTime: 60_000,
  });

  const products = (data?.products ?? []).map((p) => ({
    slug: p.slug || p._id,
    name: p.name,
    brand: p.category,
    price: p.retailPrice,
    image: resolveImage(p.imageUrl, p.slug),
  }));

  if (!cat && !isLoading) {
    return (
      <PageShell>
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-coal/5 grid place-items-center">
            <Package className="size-8 text-coal/30" />
          </div>
          <h1 className="font-display italic text-5xl mb-6">Category not found.</h1>
          <Link
            href="/products"
            className="eyebrow bg-coal text-bone px-6 py-3 hover:bg-brass hover:text-coal transition"
          >
            Browse all products
          </Link>
        </div>
      </PageShell>
    );
  }

  const catName = cat?.name || slug.replace(/-/g, " ");

  return (
    <PageShell>
      <PageHeader
        title={catName}
        subtitle={`${(data?.total ?? 0).toLocaleString()}+ curated products in ${catName}.`}
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Categories", to: "/products" },
          { label: catName },
        ]}
      />
      <section className="max-w-[1600px] mx-auto px-5 lg:px-10 py-10">
        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-paper animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-coal/15">
            <p className="text-muted-foreground">
              No products in this category yet.
            </p>
            <Link
              href="/products"
              className="mt-3 text-coal text-sm eyebrow underline"
            >
              Browse all products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {products.map((p, i) => (
              <ProductCard key={p.slug} p={p} index={i} />
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
