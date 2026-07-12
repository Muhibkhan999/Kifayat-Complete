import { Link } from "wouter";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import a from "@/assets/p-headphones.jpg";
import b from "@/assets/p-watch.jpg";
import c from "@/assets/p-sneakers.jpg";
import d from "@/assets/p-serum.jpg";

const scenes = [
  { img: a, no: "01", title: "Desk, late evening.", note: "The over-ear, paired with quiet light.", slug: "wireless-over-ear-headphones" },
  { img: b, no: "02", title: "Wrist, mid-morning.", note: "Steel — read at a glance.", slug: "classic-steel-smartwatch" },
  { img: c, no: "03", title: "Hallway, Sunday.", note: "Low-tops, unhurried.", slug: "minimal-white-sneakers" },
  { img: d, no: "04", title: "Vanity, first light.", note: "Three drops — a small ritual.", slug: "vitamin-c-glow-serum-30ml" },
];

export function Lookbook() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const sp = useSpring(scrollYProgress, { stiffness: 60, damping: 24 });
  const yA = useTransform(sp, [0, 1], ["6%", "-6%"]);
  const yB = useTransform(sp, [0, 1], ["-4%", "4%"]);

  return (
    <section ref={ref} className="bg-coal text-bone py-20 lg:py-32 overflow-hidden">
      <div className="max-w-[1600px] mx-auto px-5 lg:px-10">
        <div className="flex items-end justify-between mb-14 lg:mb-20">
          <div>
            <p className="eyebrow text-bone/40 mb-3">§ Lookbook · N° 03</p>
            <h2 className="font-display italic text-5xl lg:text-7xl leading-[0.9]">Objects,<br /><span className="text-brass">in context.</span></h2>
          </div>
          <Link href="/products" className="hidden md:inline-flex items-center gap-2 eyebrow text-bone/70 border border-bone/25 px-5 py-3 hover:bg-bone hover:text-coal transition">
            Shop all <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {scenes.map((s, i) => (
            <motion.div
              key={s.slug}
              style={reduce ? undefined : { y: i % 2 === 0 ? yA : yB }}
              className="will-change-transform"
            >
              <Link href={`/products/${s.slug}`} className="group block">
                <div className="relative aspect-[3/4] bg-paper overflow-hidden mb-5">
                  <img src={s.img} alt={s.title} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                  <span className="absolute top-4 left-4 eyebrow text-bone bg-coal/70 px-2 py-1">{s.no}</span>
                  <span className="absolute inset-x-4 bottom-4 h-10 bg-bone text-coal eyebrow flex items-center justify-center gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition">
                    View object <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
                  </span>
                </div>
                <p className="eyebrow text-bone/40 mb-1">{s.no} — {s.note}</p>
                <h3 className="font-display italic text-2xl lg:text-3xl text-bone group-hover:text-brass transition">{s.title}</h3>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
