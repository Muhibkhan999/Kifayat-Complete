import { PageShell } from "@/components/landing/PageShell";
import { FounderLetter } from "@/components/landing/FounderLetter";
import { ValueStrip } from "@/components/landing/ValueStrip";

export default function AboutPage() {
  return (
    <PageShell>
      <section className="bg-coal text-bone py-20 lg:py-32 px-5 lg:px-10">
        <div className="max-w-[1600px] mx-auto">
          <p className="eyebrow text-bone/40 mb-6">§ Our story</p>
          <h1 className="font-display italic text-6xl sm:text-8xl lg:text-[10rem] leading-[0.85]">
            About<br /><span className="text-brass">Kifayat.</span>
          </h1>
        </div>
      </section>
      <FounderLetter />
      <ValueStrip />
    </PageShell>
  );
}
