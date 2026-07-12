import { useState } from "react";
import { PageShell, PageHeader } from "@/components/landing/PageShell";
import { toast } from "sonner";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Message received. We'll respond within 24 hours.");
    setName(""); setEmail(""); setMsg("");
  }

  return (
    <PageShell>
      <PageHeader title="Contact us" subtitle="We read every message and respond within 24 hours."
        breadcrumbs={[{ label: "Home", to: "/" }, { label: "Contact" }]} />
      <section className="max-w-2xl mx-auto px-5 py-16">
        <form onSubmit={submit} className="space-y-6">
          <label className="block">
            <span className="eyebrow text-muted-foreground mb-2 block">Your name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full h-12 px-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground mb-2 block">Email address</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="w-full h-12 px-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
          </label>
          <label className="block">
            <span className="eyebrow text-muted-foreground mb-2 block">Message</span>
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} required rows={5} className="w-full px-4 py-3 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition resize-none" />
          </label>
          <button type="submit" className="w-full h-12 bg-coal text-bone eyebrow hover:bg-brass hover:text-coal transition">Send message</button>
        </form>

        <div className="mt-16 pt-10 border-t border-coal/10 grid sm:grid-cols-2 gap-8">
          <div>
            <p className="eyebrow text-coal/50 mb-3">§ Studio</p>
            <p className="font-display italic text-xl">Studio 12, Khayaban-e-Shahbaz<br />Karachi, Pakistan</p>
          </div>
          <div>
            <p className="eyebrow text-coal/50 mb-3">§ Hours</p>
            <p className="font-display italic text-xl">Mon–Sat · 10am–6pm<br />Sunday closed</p>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
