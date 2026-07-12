import { Link } from "wouter";
import { PageShell, PageHeader } from "@/components/landing/PageShell";
import { ProductCard } from "@/components/shop/ProductCard";
import { getCategory, productsByCategory } from "@/lib/shop-data";

export default function CategoryPage({ slug }: { slug: string }) {
  const cat = getCategory(slug);

  if (!cat) {
    return (
      <PageShell>
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <h1 className="font-display italic text-5xl mb-6">Category not found.</h1>
          <Link href="/products" className="eyebrow bg-coal text-bone px-6 py-3 hover:bg-brass hover:text-coal transition">Browse all products</Link>
        </div>
      </PageShell>
    );
  }

  const products = productsByCategory(slug);

  return (
    <PageShell>
      <PageHeader
        title={cat.name}
        subtitle={`${cat.count.toLocaleString()}+ curated products in ${cat.name}.`}
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Categories", to: "/products" }, { label: cat.name }]}
      />
      <section className="max-w-[1600px] mx-auto px-5 lg:px-10 py-10">
        {products.length === 0 ? (
          <p className="text-center text-muted-foreground py-16">No products yet in this category.</p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8">
            {products.map((p, i) => (
              <ProductCard key={p.id} p={{ slug: p.slug, name: p.name, brand: p.brand, price: p.price, oldPrice: p.oldPrice, image: p.image, badge: p.badge }} index={i} />
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
