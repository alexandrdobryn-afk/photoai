"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { isDemoMode } from "@/lib/api";
import toast from "react-hot-toast";

type Mode = "signin" | "register";

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    try {
      if (mode === "register") {
        await api.post("/auth/register", { name, email, password });
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error("Check email, password, and backend status");
        return;
      }

      router.push("/dashboard");
    } catch {
      toast.error("Backend is not available yet");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-ink-900 grid lg:grid-cols-[1fr_480px]">
      <section className="hidden lg:flex relative overflow-hidden px-16 py-14 flex-col justify-between border-r border-surface-3">
        <div className="fixed inset-0 bg-grid-pattern bg-grid opacity-100 pointer-events-none" />
        <Link href="/" className="relative z-10 flex items-center gap-2 text-ink-100">
          <div className="w-7 h-7 bg-accent rounded-md flex items-center justify-center">
            <span className="text-ink-900 font-display font-black text-sm">P</span>
          </div>
          <span className="font-display font-bold text-lg">PhotoAI</span>
        </Link>
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-widest text-accent mb-5">
            Identity profile
          </p>
          <h1 className="font-display text-6xl font-black leading-none text-ink-50">
            Build once.
            <br />
            Generate anywhere.
          </h1>
          <p className="text-ink-300 mt-6 max-w-md leading-relaxed">
            Upload identity photos, create a reusable profile, then generate from reference scenes with either Flux2 API or Flux PuLID + LoRA.
          </p>
        </div>
      </section>

      <section className="px-6 py-8 flex items-center justify-center">
        <div className="w-full max-w-sm">
          <Link href="/" className="btn-ghost mb-8 inline-flex">
            <ArrowLeft size={16} />
            Back
          </Link>

          <div className="mb-8">
            <h2 className="font-display text-4xl font-black text-ink-50">
              {mode === "signin" ? "Sign in" : "Create account"}
            </h2>
            <p className="text-sm text-ink-400 mt-2">
              {isDemoMode
                ? "Demo mode is active. Any email and password will open the interface."
                : mode === "signin"
                  ? "Enter your account to open the generator."
                  : "Create a local test account for this backend."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-6">
            {(["signin", "register"] as Mode[]).map((item) => (
              <button
                key={item}
                onClick={() => setMode(item)}
                className={[
                  "rounded-lg border px-3 py-2 text-sm font-medium transition-all",
                  mode === item
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-surface-3 bg-surface-2 text-ink-400 hover:text-ink-100",
                ].join(" ")}
              >
                {item === "signin" ? "Sign in" : "Register"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="label">Name</label>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="input"
                  placeholder="Alex"
                />
              </div>
            )}
            <div>
              <label className="label">Email</label>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input"
                type="password"
                minLength={6}
                placeholder="At least 6 characters"
                required
              />
            </div>
            <button
              className="btn-primary w-full justify-center"
              disabled={loading}
              type="submit"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
