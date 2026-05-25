import Link from "next/link";
import { ArrowRight, Zap, Shield, Layers } from "lucide-react";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-ink-900 overflow-hidden">
      {/* Grid background */}
      <div
        className="fixed inset-0 bg-grid-pattern bg-grid opacity-100 pointer-events-none"
        aria-hidden
      />

      {/* Glow orb */}
      <div
        className="fixed top-[-20%] left-[50%] translate-x-[-50%] w-[800px] h-[800px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(232,255,71,0.04) 0%, transparent 70%)",
        }}
        aria-hidden
      />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-accent rounded-md flex items-center justify-center">
            <span className="text-ink-900 font-display font-black text-sm">P</span>
          </div>
          <span className="font-display font-bold text-ink-50 text-lg tracking-tight">
            PhotoAI
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/auth/signin" className="btn-ghost text-sm">
            Sign in
          </Link>
          <Link href="/auth/signin" className="btn-primary text-sm py-2">
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-8 pt-24 pb-32">
        <div className="max-w-4xl">
          {/* Tag */}
          <div className="inline-flex items-center gap-2 bg-surface-2 border border-surface-3 rounded-full px-4 py-1.5 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span className="text-xs font-mono text-ink-300 tracking-widest uppercase">
              Identity-preserving AI
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-display text-6xl md:text-8xl font-black leading-[0.95] text-ink-50 mb-6">
            Your face.
            <br />
            <em className="gradient-text not-italic">Any scene.</em>
            <br />
            Always you.
          </h1>

          <p className="text-ink-300 text-lg md:text-xl max-w-xl mb-10 font-body leading-relaxed">
            Upload 3–10 photos. We lock your identity — face, structure, body
            proportions — then place you into any scene with cinematic
            precision.
          </p>

          <div className="flex items-center gap-4 flex-wrap">
            <Link href="/auth/signin" className="btn-primary text-base px-8 py-4">
              Start for free
              <ArrowRight size={18} />
            </Link>
            <span className="text-ink-400 text-sm font-body">
              No credit card required
            </span>
          </div>
        </div>

        {/* Sample grid */}
        <div className="mt-20 grid grid-cols-3 md:grid-cols-5 gap-3 opacity-60">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] rounded-lg bg-surface-2 border border-surface-3 overflow-hidden"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div
                className="w-full h-full"
                style={{
                  background: `linear-gradient(${135 + i * 18}deg, #16161f, #22222c)`,
                }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-7xl mx-auto px-8 py-24 border-t border-surface-2">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: Shield,
              title: "Identity Lock",
              desc: "PuLID + InstantID embedding preserves your exact face structure, eyes, nose, skin tone — generation after generation.",
            },
            {
              icon: Layers,
              title: "Full Body Consistency",
              desc: "ControlNet Depth maps preserve your body proportions. Not just face swap — your entire presence in the scene.",
            },
            {
              icon: Zap,
              title: "Cinematic Quality",
              desc: "FLUX.1 Dev backbone with GFPGAN face restore and Real-ESRGAN 4× upscale. Production-grade output every time.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card group">
              <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center mb-4 group-hover:bg-accent/15 transition-colors">
                <Icon size={18} className="text-accent" />
              </div>
              <h3 className="font-display text-xl font-bold text-ink-50 mb-2">
                {title}
              </h3>
              <p className="text-ink-400 text-sm leading-relaxed font-body">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-7xl mx-auto px-8 py-24">
        <div
          className="rounded-2xl p-12 text-center"
          style={{
            background:
              "linear-gradient(135deg, #111119 0%, #18181f 50%, #111119 100%)",
            border: "1px solid #2c2c38",
          }}
        >
          <h2 className="font-display text-4xl md:text-5xl font-black text-ink-50 mb-4">
            Ready to see yourself <em className="gradient-text not-italic">anywhere?</em>
          </h2>
          <p className="text-ink-400 mb-8 font-body">
            Join thousands of creators using PhotoAI.
          </p>
          <Link href="/auth/signin" className="btn-primary text-base px-10 py-4">
            Create your profile
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
