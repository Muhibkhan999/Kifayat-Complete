import { Link } from "wouter";
import { PageShell } from "@/components/landing/PageShell";
import { getProduct, products as allProducts } from "@/lib/shop-data";
import { Heart, Minus, Plus, Star, Truck, RotateCcw, ShieldCheck, Check, Lock, ArrowUpRight, Expand, Package, Tag, ChevronRight } from "lucide-react";
import { lazy, Suspense, useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ZoomImage } from "@/components/shop/ZoomImage";
import { Reveal } from "@/components/motion/Reveal";
import { cart } from "@/lib/cart-store";
import { toast } from "sonner";
import { ReviewsSection } from "@/components/shop/ReviewsAndQA";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiProduct } from "@/lib/api";
import { resolveImage } from "@/lib/product-image-map";

const Lightbox = lazy(() =>
  import("@/components/shop/Lightbox").then((m) => ({ default: m.Lightbox }))
);

/* ── Helpers ────────────────────────────────────────────────────────────── */

/** Parse a raw description string into clean bullet points. */
function parseDescription(raw: string): string[] {
  if (!raw) return [];

  // Strip WordPress shortcodes, HTML tags, &nbsp; entities, and video blocks
  let cleaned = raw
    .replace(/\[.*?\]/g, "")            // [video], [caption], etc.
    .replace(/<[^>]*>/g, "")            // any HTML tags
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/gi, "'")
    .trim();

  // Split into lines first
  const lines = cleaned.split(/\r?\n/);
  let candidates: string[] = [];

  for (const line of lines) {
    const trimmed = line.replace(/^\t+|\s+$/g, "").trim();
    if (!trimmed) continue;
    candidates.push(trimmed);
  }

  // If we have very few lines, split by sentences to create bullet points
  if (candidates.length <= 2) {
    const allText = candidates.join(" ");
    candidates = allText.split(/(?<=[.!?])\s+/);
  }

  const bullets: string[] = [];
  for (const item of candidates) {
    const trimmed = item.trim();
    if (!trimmed) continue;

    // If line starts with a bullet-like marker, strip it
    const stripped = trimmed
      .replace(/^[-•*]\s+/, "")
      .replace(/^\d+[.)]\s+/, "")
      .trim();

    if (stripped.length < 5) continue; // skip very short fragments
    bullets.push(stripped);
  }

  return bullets;
}

/** Extract the product title from description (first meaningful line). */
function extractTitle(raw: string): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/\[.*?\]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
  const first = cleaned.split(/\r?\n/)[0]?.trim();
  if (first && first.length > 3 && first.length < 200) return first;
  return null;
}

function mapApiToSeed(p: ApiProduct) {
  return {
    id: p._id,
    name: p.name,
    slug: p.slug || p._id,
    price: p.retailPrice,
    rating: 0,
    reviews: 0,
    image: resolveImage(p.imageUrl, p.slug),
    category: p.category,
    brand: p.category,
    stock: p.stock,
    description: p.description || "",
    features: [] as string[],
  };
}

/* ── Sub-components ─────────────────────────────────────────────────────── */

function Cell({
  className = "",
  children,
  pad = true,
  delay = 0,
}: {
  className?: string;
  children: React.ReactNode;
  pad?: boolean;
  delay?: number;
}) {
  return (
    <Reveal
      delay={delay}
      className={`bg-card border border-coal/10 ${pad ? "p-6 lg:p-8" : ""} ${className}`}
    >
      {children}
    </Reveal>
  );
}

function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0)
    return (
      <span className="eyebrow bg-red-100 text-red-700 px-2.5 py-0.5 rounded">
        Out of stock
      </span>
    );
  if (stock <= 10)
    return (
      <span className="eyebrow bg-amber-100 text-amber-700 px-2.5 py-0.5 rounded">
        Only {stock} left
      </span>
    );
  return (
    <span className="eyebrow bg-green-100 text-green-700 px-2.5 py-0.5 rounded">
      In stock
    </span>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */

export default function ProductDetailPage({ slug }: { slug: string }) {
  const { data: apiData } = useQuery({
    queryKey: ["product", slug],
    queryFn: () =>
      api.get<{ product: ApiProduct }>(`/products/slug/${slug}`),
    retry: false,
    staleTime: 60_000,
  });

  const apiProduct = apiData?.product ? mapApiToSeed(apiData.product) : null;
  const product = apiProduct || getProduct(slug);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  // Parse description into bullet points
  const bullets = useMemo(
    () => parseDescription(product?.description || ""),
    [product?.description]
  );

  if (!product) {
    return (
      <PageShell>
        <div className="max-w-3xl mx-auto px-5 py-32 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-coal/5 grid place-items-center">
            <Package className="size-8 text-coal/30" />
          </div>
          <h1 className="font-display text-6xl mb-4">Not found.</h1>
          <p className="text-muted-foreground mb-8">
            This object may have been removed or is no longer in our edit.
          </p>
          <Link
            href="/products"
            className="bg-coal text-bone eyebrow px-8 py-4 inline-block hover:bg-brass hover:text-coal transition"
          >
            Browse the catalogue ↗
          </Link>
        </div>
      </PageShell>
    );
  }

  const images = product.images ?? [
    product.image,
    product.image,
    product.image,
  ];
  const pairings = allProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 3);
  const savings = product.oldPrice
    ? product.oldPrice - product.price
    : 0;

  function addToBag() {
    cart.add({
      _id: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      price: product.price,
      image: product.image,
      qty,
    });
    toast.success("Added to bag.");
  }

  const fallbackReviews = [
    {
      rating: 5,
      comment: "Exactly as described. Arrived quickly, packed beautifully.",
      who: "Zain A.",
      city: "Lahore",
    },
    {
      rating: 5,
      comment: "Very pleased with the quality. Will buy again.",
      who: "Sara M.",
      city: "Karachi",
    },
    {
      rating: 4,
      comment:
        "Good product. Delivery took 3 days but worth the wait.",
      who: "Ali H.",
      city: "Islamabad",
    },
  ];

  return (
    <PageShell>
      {/* ── Breadcrumb ────────────────────────────────────────────── */}
      <div className="max-w-[1600px] mx-auto px-5 lg:px-10 pt-6 pb-2">
        <nav className="eyebrow text-coal/50 flex gap-2 flex-wrap items-center">
          <Link href="/" className="hover:text-coal transition">
            Home
          </Link>
          <ChevronRight className="size-3" />
          <Link href="/products" className="hover:text-coal transition">
            Products
          </Link>
          <ChevronRight className="size-3" />
          <Link
            href={`/category/${product.category}`}
            className="hover:text-coal transition capitalize"
          >
            {product.category}
          </Link>
          <ChevronRight className="size-3" />
          <span className="text-coal truncate max-w-[200px]">
            {product.name}
          </span>
        </nav>
      </div>

      {/* ── Main grid ────────────────────────────────────────────── */}
      <section className="max-w-[1600px] mx-auto px-5 lg:px-10 py-8 lg:py-12 grid lg:grid-cols-[1fr_480px] gap-8 lg:gap-16 items-start">
        {/* Images */}
        <div className="space-y-3">
          <div className="relative aspect-[4/5] bg-paper overflow-hidden">
            <ZoomImage
              src={images[activeImg]}
              alt={product.name}
              className="size-full"
            />
            <button
              onClick={() => setLightbox(activeImg)}
              className="absolute top-4 right-4 size-10 grid place-items-center bg-bone/85 hover:bg-bone transition"
            >
              <Expand className="size-4" strokeWidth={1.4} />
            </button>
            {product.badge && (
              <span className="absolute top-4 left-4 eyebrow bg-brass text-coal px-2.5 py-1">
                {product.badge}
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`flex-none w-20 h-24 overflow-hidden border-2 transition ${
                    i === activeImg
                      ? "border-coal"
                      : "border-transparent hover:border-coal/30"
                  }`}
                >
                  <img
                    src={img}
                    alt=""
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <div>
            <p className="eyebrow text-coal/50 mb-2">
              {product.brand}
            </p>
            <h1 className="font-display italic text-4xl lg:text-5xl leading-[0.95]">
              {product.name}
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-display italic text-3xl lg:text-4xl">
              Rs {product.price.toLocaleString()}
            </span>
            {product.oldPrice && (
              <>
                <span className="text-coal/40 line-through text-lg">
                  Rs {product.oldPrice.toLocaleString()}
                </span>
                <span className="eyebrow bg-brass text-coal px-2 py-0.5">
                  Save Rs {savings.toLocaleString()}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {product.rating > 0 && (
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`size-3.5 ${
                      s <= Math.round(product.rating)
                        ? "fill-brass text-brass"
                        : "text-coal/20"
                    }`}
                    strokeWidth={1.2}
                  />
                ))}
                <span className="eyebrow text-coal/50 ml-1">
                  {product.rating} ({product.reviews.toLocaleString()}{" "}
                  reviews)
                </span>
              </div>
            )}
            <StockBadge stock={product.stock} />
          </div>

          {/* ── Description as bullet points ──────────────────────── */}
          {bullets.length > 0 && (
            <div className="border border-coal/10 rounded-lg p-5 bg-paper/50">
              <p className="eyebrow text-coal/50 mb-3 flex items-center gap-2">
                <Tag className="size-3" />
                Description
              </p>
              <ul className="space-y-2.5">
                {bullets.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-coal/80 leading-relaxed"
                  >
                    <Check
                      className="size-3.5 text-brass shrink-0 mt-0.5"
                      strokeWidth={2.5}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Fallback: plain description if no bullets parsed */}
          {bullets.length === 0 && product.description && (
            <div className="border border-coal/10 rounded-lg p-5 bg-paper/50">
              <p className="eyebrow text-coal/50 mb-3">Description</p>
              <p className="text-coal/70 leading-relaxed text-sm lg:text-base whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Features from seed data */}
          {product.features.length > 0 && (
            <div>
              <p className="eyebrow text-coal/50 mb-3">Key Features</p>
              <ul className="space-y-2">
                {product.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-center gap-2 text-sm"
                  >
                    <Check
                      className="size-3.5 text-brass shrink-0"
                      strokeWidth={2}
                    />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quantity + Add to bag */}
          <div className="flex items-center gap-3 border border-coal/15 w-fit">
            <button
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="size-11 grid place-items-center hover:bg-coal hover:text-bone transition"
            >
              <Minus className="size-3.5" strokeWidth={1.5} />
            </button>
            <span className="w-10 text-center font-mono">{qty}</span>
            <button
              onClick={() => setQty(Math.min(product.stock, qty + 1))}
              className="size-11 grid place-items-center hover:bg-coal hover:text-bone transition"
            >
              <Plus className="size-3.5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="space-y-3">
            <button
              onClick={addToBag}
              disabled={product.stock <= 0}
              className="w-full h-14 bg-coal text-bone eyebrow hover:bg-brass hover:text-coal transition flex items-center justify-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {product.stock <= 0
                ? "Out of stock"
                : `Add to bag — Rs ${(product.price * qty).toLocaleString()}`}
            </button>
            <WishlistButton
              productId={product.id}
              className="w-full h-11 border border-coal/15 eyebrow hover:bg-coal hover:text-bone transition"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: Truck, text: "Free over Rs 2,500" },
              { icon: RotateCcw, text: "7-day returns" },
              { icon: ShieldCheck, text: "Authentic guarantee" },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex flex-col items-center gap-2 text-center"
              >
                <Icon className="size-4 text-brass" strokeWidth={1.4} />
                <span className="eyebrow text-coal/60 text-[9px]">
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Buyer reviews ────────────────────────────────────────── */}
      <section className="bg-paper border-t border-coal/10 py-20 lg:py-28">
        <div className="max-w-[1600px] mx-auto px-5 lg:px-10">
          <Reveal>
            <p className="eyebrow text-coal/50 mb-4">§ Buyer notes</p>
            <h2 className="font-display italic text-4xl lg:text-6xl mb-12">
              What they said.
            </h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6">
            {fallbackReviews.map((r, i) => (
              <Cell key={i} delay={i * 0.08}>
                <div className="flex gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`size-3 ${
                        s <= r.rating
                          ? "fill-brass text-brass"
                          : "text-coal/20"
                      }`}
                      strokeWidth={1.2}
                    />
                  ))}
                </div>
                <p className="text-coal/80 text-sm leading-relaxed mb-4">
                  &ldquo;{r.comment}&rdquo;
                </p>
                <p className="eyebrow text-coal/50">
                  — {r.who}, {r.city}
                </p>
              </Cell>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pairings ─────────────────────────────────────────────── */}
      {pairings.length > 0 && (
        <section className="border-t border-coal/10 bg-bone py-20 lg:py-28">
          <div className="max-w-[1600px] mx-auto px-5 lg:px-10">
            <div className="flex items-end justify-between mb-10 lg:mb-16">
              <Reveal>
                <p className="eyebrow text-coal/50 mb-3">The Pairing</p>
                <h2 className="font-display text-4xl lg:text-7xl leading-[0.95]">
                  Goes well
                  <br />
                  with{" "}
                  <span className="italic text-brass">these.</span>
                </h2>
              </Reveal>
              <Link
                href="/products"
                className="hidden md:inline-flex items-center gap-2 eyebrow border border-coal/15 px-6 py-3 hover:bg-coal hover:text-bone transition"
              >
                See all <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {pairings.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.08}>
                  <Link
                    href={`/products/${p.slug}`}
                    className="group block"
                  >
                    <div className="aspect-[4/5] bg-paper overflow-hidden mb-4">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="size-full object-cover transition duration-700 group-hover:scale-[1.06]"
                      />
                    </div>
                    <p className="eyebrow text-coal/40 mb-1">
                      {p.brand}
                    </p>
                    <h3 className="font-display text-2xl lg:text-3xl leading-tight">
                      {p.name}
                    </h3>
                    <p className="text-sm mt-1">
                      Rs {p.price.toLocaleString()}
                    </p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── DB reviews ───────────────────────────────────────────── */}
      <ReviewsSection
        productId={product.id}
        fallbackRating={product.rating}
        fallbackCount={product.reviews}
      />

      {lightbox !== null && (
        <Suspense fallback={null}>
          <Lightbox
            images={images}
            index={lightbox}
            onClose={() => setLightbox(null)}
            onIndex={setLightbox}
          />
        </Suspense>
      )}
    </PageShell>
  );
}
