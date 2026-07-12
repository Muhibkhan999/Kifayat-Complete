import { Link } from "wouter";
import { PageShell } from "@/components/landing/PageShell";

export default function NotFound() {
  return (
    <PageShell>
      <div className="max-w-2xl mx-auto px-5 py-40 text-center">
        <p className="eyebrow text-coal/40 mb-6">404 — Page not found</p>
        <h1 className="font-display italic text-8xl sm:text-[12rem] leading-[0.85] mb-8">
          Lost<span className="text-brass">.</span>
        </h1>
        <p className="text-coal/60 mb-10">This page doesn't exist or has moved.</p>
        <Link href="/" className="inline-flex items-center gap-2 bg-coal text-bone eyebrow px-8 py-4 hover:bg-brass hover:text-coal transition">
          Return home →
        </Link>
      </div>
    </PageShell>
  );
}
