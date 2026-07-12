import h from "@/assets/p-headphones.jpg";
import w from "@/assets/p-watch.jpg";
import s from "@/assets/p-sneakers.jpg";
import se from "@/assets/p-serum.jpg";
import el from "@/assets/cat-electronics.jpg";
import fa from "@/assets/cat-fashion.jpg";
import ho from "@/assets/cat-home.jpg";
import be from "@/assets/cat-beauty.jpg";

export type Category = {
  slug: string;
  name: string;
  image: string;
  count: number;
};

export const categories: Category[] = [
  { slug: "electronics", name: "Electronics", image: el, count: 1240 },
  { slug: "fashion", name: "Fashion", image: fa, count: 2800 },
  { slug: "home-kitchen", name: "Home & Kitchen", image: ho, count: 960 },
  { slug: "beauty", name: "Beauty", image: be, count: 740 },
  { slug: "sports", name: "Sports", image: el, count: 410 },
  { slug: "toys", name: "Toys", image: fa, count: 280 },
];

export type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: number;
  image: string;
  images?: string[];
  badge?: string;
  category: string;
  brand: string;
  stock: number;
  description: string;
  features: string[];
};

export const products: Product[] = [
  {
    id: "1",
    slug: "wireless-over-ear-headphones",
    name: "Wireless Over-Ear Headphones",
    brand: "SonicLab",
    price: 8499,
    oldPrice: 11999,
    rating: 4.8,
    reviews: 1240,
    image: h,
    images: [h, h, h, h],
    badge: "Best seller",
    category: "electronics",
    stock: 48,
    description: "Premium wireless headphones with 40-hour battery, active noise cancellation, and studio-quality drivers. Foldable titanium frame with memory-foam cushions.",
    features: ["40-hr battery", "ANC", "Bluetooth 5.3", "USB-C charging", "Foldable"],
  },
  {
    id: "2",
    slug: "classic-steel-smartwatch",
    name: "Classic Steel Smartwatch",
    brand: "Meridian",
    price: 14999,
    oldPrice: 19999,
    rating: 4.7,
    reviews: 890,
    image: w,
    images: [w, w, w, w],
    badge: "New",
    category: "electronics",
    stock: 22,
    description: "Brushed steel case, sapphire glass, 7-day battery. Health tracking, GPS, and WhatsApp notifications — designed to be worn forever.",
    features: ["7-day battery", "GPS", "Sapphire glass", "Health tracking", "5 ATM waterproof"],
  },
  {
    id: "3",
    slug: "minimal-white-sneakers",
    name: "Minimal White Sneakers",
    brand: "Form Studio",
    price: 6499,
    rating: 4.6,
    reviews: 2100,
    image: s,
    images: [s, s, s, s],
    category: "fashion",
    stock: 120,
    description: "Italian-leather uppers on a cupsole. Clean enough to wear with everything; comfortable enough to forget you have them on.",
    features: ["Italian leather", "Rubber cupsole", "Unisex sizing", "Wipe-clean"],
  },
  {
    id: "4",
    slug: "vitamin-c-glow-serum-30ml",
    name: "Vitamin C Glow Serum 30ml",
    brand: "Lumin Lab",
    price: 3299,
    oldPrice: 4499,
    rating: 4.9,
    reviews: 3400,
    image: se,
    images: [se, se, se, se],
    badge: "Top rated",
    category: "beauty",
    stock: 200,
    description: "15% L-ascorbic acid with hyaluronic acid and ferulic acid. Brightens, firms, and protects. Dermatologist-tested, fragrance-free.",
    features: ["15% Vitamin C", "Hyaluronic acid", "Ferulic acid", "Fragrance-free", "30-day supply"],
  },
  {
    id: "5",
    slug: "fast-charging-usb-c-cable-2m",
    name: "Fast-Charging USB-C Cable 2m",
    brand: "Vold",
    price: 899,
    rating: 4.5,
    reviews: 5600,
    image: el,
    images: [el, el, el, el],
    category: "electronics",
    stock: 500,
    description: "Braided nylon, 240W PD, 2-metre length. Fits phones, laptops, earbuds, and anything else with a USB-C port.",
    features: ["240W PD", "2m length", "Braided nylon", "Universal USB-C"],
  },
  {
    id: "6",
    slug: "ceramic-mug-set-of-4",
    name: "Ceramic Mug Set of 4",
    brand: "Studio Khas",
    price: 4199,
    rating: 4.8,
    reviews: 780,
    image: ho,
    images: [ho, ho, ho, ho],
    badge: "Handmade",
    category: "home-kitchen",
    stock: 60,
    description: "Hand-thrown in Lahore, each mug is slightly unique. Dishwasher-safe, microwave-safe, 350ml capacity.",
    features: ["Hand-thrown", "350ml", "Dishwasher safe", "Microwave safe"],
  },
  {
    id: "7",
    slug: "premium-cotton-crew-tee",
    name: "Premium Cotton Crew Tee",
    brand: "Form Studio",
    price: 1999,
    rating: 4.7,
    reviews: 4200,
    image: fa,
    images: [fa, fa, fa, fa],
    category: "fashion",
    stock: 300,
    description: "240gsm combed cotton, pre-shrunk, boxy fit. The last white tee you'll need to buy.",
    features: ["240gsm cotton", "Pre-shrunk", "Boxy fit", "Unisex"],
  },
  {
    id: "8",
    slug: "aromatic-hair-oil-100ml",
    name: "Aromatic Hair Oil 100ml",
    brand: "Lumin Lab",
    price: 1799,
    oldPrice: 2299,
    rating: 4.6,
    reviews: 1900,
    image: be,
    images: [be, be, be, be],
    category: "beauty",
    stock: 150,
    description: "Castor + argan + rosemary oil blend. Lightweight, non-greasy. Apply to scalp twice weekly.",
    features: ["Castor oil", "Argan oil", "Rosemary", "100ml", "Non-greasy"],
  },
];

export function getProduct(slugOrId: string): Product | undefined {
  return products.find((p) => p.slug === slugOrId || p.id === slugOrId);
}

export function getCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

export function productsByCategory(slug: string): Product[] {
  return products.filter((p) => p.category === slug);
}
