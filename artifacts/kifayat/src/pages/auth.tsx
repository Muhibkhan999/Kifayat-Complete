import { useState } from "react";
import { useLocation } from "wouter";
import { PageShell } from "@/components/landing/PageShell";
import { api, type ApiUser } from "@/lib/api";
import { setUser } from "@/lib/auth-store";
import { ArrowUpRight, Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

type Mode = "signin" | "signup" | "verify";

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>("signin");
  const [pendingEmail, setPendingEmail] = useState("");
  const [, navigate] = useLocation();
  const [busy, setBusy] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState("Prefer not to say");
  const [otp, setOtp] = useState("");
  const [showPw, setShowPw] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (mode === "signin") {
        const res = await api.post<{ success: boolean; user: ApiUser }>("/auth/login", { email, password });
        setUser(res.user);
        toast.success(`Welcome back, ${res.user.name.split(" ")[0]}!`);
        navigate("/");
      } else if (mode === "signup") {
        await api.post("/auth/register", { name, email, password, gender });
        setPendingEmail(email);
        setMode("verify");
        toast.success("Check your email for the verification code.");
      } else if (mode === "verify") {
        const res = await api.post<{ success: boolean; user: ApiUser }>("/auth/verify-otp", { email: pendingEmail, otp });
        setUser(res.user);
        toast.success("Account verified! Welcome to Kifayat.");
        navigate("/");
      }
    } catch (err: unknown) {
      const error = err as { message?: string; requiresVerification?: boolean };
      if (error.requiresVerification) { setPendingEmail(email); setMode("verify"); toast.info("Please verify your email first."); }
      else toast.error(error.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function resendOTP() {
    try {
      await api.post("/auth/resend-otp", { email: pendingEmail });
      toast.success("New code sent!");
    } catch (err: unknown) {
      toast.error((err as { message?: string }).message || "Failed to resend.");
    }
  }

  return (
    <PageShell>
      <div className="min-h-[80vh] grid lg:grid-cols-2">
        <div className="hidden lg:block relative overflow-hidden bg-coal">
          <div className="absolute inset-0 bg-coal" />
          <div className="relative z-10 h-full flex flex-col justify-between p-12">
            <p className="font-display italic text-5xl text-bone leading-[0.95]">
              {mode === "signin" ? <>Welcome<br />back<span className="text-brass">.</span></> : mode === "signup" ? <>Join<br />Kifayat<span className="text-brass">.</span></> : <>Verify<br />your email<span className="text-brass">.</span></>}
            </p>
            <div>
              <p className="font-display italic text-3xl text-bone/60 mb-2">Objects, considered.</p>
              <p className="eyebrow text-bone/40">Pakistan-wide · Since 2024</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center px-6 py-16 bg-bone">
          <div className="w-full max-w-md">
            <p className="eyebrow text-coal/50 mb-6">
              {mode === "signin" ? "§ Sign in" : mode === "signup" ? "§ Create account" : "§ Verify email"}
            </p>

            {mode === "verify" ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <p className="text-coal/70 text-sm">We sent a 6-digit code to <strong>{pendingEmail}</strong></p>
                <label className="block">
                  <span className="eyebrow text-muted-foreground mb-2 block">Verification code</span>
                  <input value={otp} onChange={(e) => setOtp(e.target.value)} type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required placeholder="000000"
                    className="w-full h-12 px-4 bg-bone border border-coal/15 outline-none focus:border-coal text-2xl tracking-widest text-center font-mono transition" />
                </label>
                <button type="submit" disabled={busy} className="w-full h-12 bg-coal text-bone eyebrow hover:bg-brass hover:text-coal transition disabled:opacity-60 flex items-center justify-center gap-3">
                  {busy ? "Verifying…" : "Verify & sign in"} <ArrowUpRight className="size-4" strokeWidth={1.5} />
                </button>
                <button type="button" onClick={resendOTP} className="w-full text-sm text-coal/50 hover:text-coal transition eyebrow">Resend code</button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "signup" && (
                  <>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground mb-2 block">Full name</span>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-coal/40" strokeWidth={1.4} />
                        <input value={name} onChange={(e) => setName(e.target.value)} type="text" required placeholder="Hira Naqvi" className="w-full h-12 pl-11 pr-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
                      </div>
                    </label>
                    <label className="block">
                      <span className="eyebrow text-muted-foreground mb-2 block">Gender</span>
                      <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full h-12 px-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition">
                        <option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
                      </select>
                    </label>
                  </>
                )}
                <label className="block">
                  <span className="eyebrow text-muted-foreground mb-2 block">Email</span>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-coal/40" strokeWidth={1.4} />
                    <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="you@example.com" className="w-full h-12 pl-11 pr-4 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
                  </div>
                </label>
                <label className="block">
                  <span className="eyebrow text-muted-foreground mb-2 block">Password</span>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-coal/40" strokeWidth={1.4} />
                    <input value={password} onChange={(e) => setPassword(e.target.value)} type={showPw ? "text" : "password"} required placeholder="••••••••" minLength={8} className="w-full h-12 pl-11 pr-11 bg-bone border border-coal/15 outline-none focus:border-coal text-sm transition" />
                    <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-coal/40 hover:text-coal transition">
                      {showPw ? <EyeOff className="size-4" strokeWidth={1.4} /> : <Eye className="size-4" strokeWidth={1.4} />}
                    </button>
                  </div>
                </label>
                <button type="submit" disabled={busy} className="group w-full inline-flex items-center justify-between gap-3 bg-coal text-bone eyebrow px-6 py-4 hover:bg-brass hover:text-coal transition disabled:opacity-60">
                  <span>{busy ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}</span>
                  <ArrowUpRight className="size-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" strokeWidth={1.5} />
                </button>
                <p className="eyebrow text-muted-foreground text-center">
                  {mode === "signin" ? "New here?" : "Already with us?"}{" "}
                  <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="text-coal hover:text-brass transition link-draw">
                    {mode === "signin" ? "Create an account →" : "Sign in instead →"}
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
