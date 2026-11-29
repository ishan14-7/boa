"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, FileSpreadsheet, FileText, Lock, MessageSquareQuote, Plus, Scale, ShieldCheck, X } from "lucide-react";
import { Logo } from "@/components/bits";
import { Pixel } from "@/components/pixel";
import { AsciiBoa, BoaMascot, PixelMouse } from "@/components/mascot";
import { ThemeToggle, useTheme } from "@/components/theme";
import { ConnectorMark } from "@/components/connector-mark";
import { cn } from "@/lib/format";
import { CountUp, Eyebrow, Reveal, useSeen } from "./ui";

export type Role = { id: string; name: string; role: string; group: string; color: string; duty: string };
export type Demo = { id: string; name: string; tagline: string; agents: number; open: number; story: string };
type Props = { roles: Role[]; demos: Demo[]; connectors: { id: string; name: string; mono: string; color: string }[]; yours: { id: string; name: string; agents: number }[] };

const GROUPS = ["Core", "Payables", "Receivables", "Tax & compliance", "Treasury", "Close & reporting", "Industry"];

export function Landing({ roles, demos, connectors, yours }: Props) {
  return (
    <div className="bg-panel text-ink">
      <Nav />
      <Hero roles={roles} />
      <Connectors connectors={connectors} />
      <Statement />
      <Story />
      <Bento />
      <HowItWorks />
      <Explain />
      <Control />
      <Roster roles={roles} />
      <OfficeTeaser roles={roles} />
      <Demos demos={demos} yours={yours} />
      <Faq />
      <FinalCta />
      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ nav */

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-colors duration-300", scrolled ? "border-b border-line bg-panel/85 text-ink backdrop-blur-xl" : "text-white")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 md:px-8">
        <Link href="/"><Logo /></Link>
        <nav className={cn("hidden items-center gap-6 text-[14px] md:flex", scrolled ? "text-ink-2" : "text-white/70")}>
          {[["Product", "#product"], ["How it works", "#how"], ["Agents", "#agents"], ["Trust", "#trust"], ["Office", "/office"]].map(([l, h]) => (
            <a key={l} href={h} className={cn("transition", scrolled ? "hover:text-ink" : "hover:text-white")}>{l}</a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle dark={!scrolled} />
          <Link href="/c/sarvam" className={cn("hidden rounded-full px-4 py-2 text-[14px] transition sm:block", scrolled ? "text-ink-2 hover:text-ink" : "text-white/80 hover:text-white")}>Live demo</Link>
          <Link href="/onboard" className="rounded-full bg-lime px-4 py-2 text-[14px] font-medium text-lime-ink transition hover:brightness-95">Get started</Link>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero({ roles }: { roles: Role[] }) {
  const router = useRouter();
  const [site, setSite] = useState("");
  return (
    <section className="relative overflow-hidden bg-night pb-10 pt-36 text-white md:pt-44">
      {/* moving light, Unicorn-style, under a Factory grid */}
      <div className="pointer-events-none absolute inset-0">
        <div className="blob-a absolute left-[10%] top-[8%] h-[520px] w-[520px] rounded-full bg-violet/50 blur-[120px]" />
        <div className="blob-b absolute right-[6%] top-[18%] h-[460px] w-[460px] rounded-full bg-[#1d8f8f]/45 blur-[120px]" />
        <div className="blob-c absolute left-[38%] top-[36%] h-[380px] w-[380px] rounded-full bg-lime/25 blur-[110px]" />
        <div className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_50%_30%,black_20%,transparent_75%)]" />
      </div>
      <div className="relative mx-auto max-w-5xl px-5 text-center">
        <Bo />
        <div className="fade-up" style={{ animationDuration: "0.8s" }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12.5px] text-white/80 backdrop-blur">
            <span className="rounded-full bg-lime px-1.5 py-0.5 text-[10.5px] font-semibold text-lime-ink">NEW</span>
            42 finance roles · one autonomous team
          </span>
        </div>
        <div className="fade-up" style={{ animationDelay: "80ms", animationDuration: "0.8s" }}>
          <h1 className="font-display mx-auto mt-6 max-w-4xl text-[46px] leading-[0.98] sm:text-[68px] md:text-[86px]">
            The finance team that <span className="font-serif-i text-lime">never</span> sleeps.
          </h1>
        </div>
        <div className="fade-up" style={{ animationDelay: "160ms", animationDuration: "0.8s" }}>
          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-white/65 md:text-[19px]">
            boa’s agents learn your books, reconcile every source, recover what you’re owed and explain every call. Anything that matters waits for your OK.
          </p>
        </div>
        <div className="fade-up" style={{ animationDelay: "240ms", animationDuration: "0.8s" }}>
          <form onSubmit={(e) => { e.preventDefault(); router.push(`/onboard${site.trim() ? `?website=${encodeURIComponent(site.trim())}` : ""}`); }} className="mx-auto mt-9 flex max-w-md items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] p-1.5 pl-5 backdrop-blur">
            <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="yourcompany.com" className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/40" />
            <button className="flex shrink-0 items-center gap-1.5 rounded-full bg-lime px-4 py-2.5 text-[14px] font-medium text-lime-ink hover:brightness-95">Start onboarding <ArrowRight className="h-4 w-4" /></button>
          </form>
          <Link href="/c/sarvam" className="mt-4 inline-flex items-center gap-1 text-[14px] text-white/60 hover:text-white">or watch the agents work on a live demo <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
      </div>
      <div className="fade-up relative mx-auto mt-16 max-w-6xl px-4 md:px-8" style={{ animationDelay: "320ms", animationDuration: "0.8s" }}>
        <ProductFrame roles={roles} />
      </div>
    </section>
  );
}

const FEED = [
  { who: "compute_auditor", text: "₹18.6L billed after the H100 node was shut down", tag: "Needs you", tone: "saffron" },
  { who: "compute_auditor", text: "AWS p5 invoice matches what ran", tag: "Closed", tone: "leaf" },
  { who: "tax_compliance", text: "₹1,51,200 GST credit at risk: supplier hasn’t filed", tag: "Needs you", tone: "saffron" },
  { who: "compute_auditor", text: "₹39,200 E2E difference accepted under materiality rule", tag: "Accepted by rule", tone: "teal" },
  { who: "ap_matcher", text: "₹9,91,200 bill sent twice: second payment blocked", tag: "Needs you", tone: "saffron" },
];

/** A live-feeling picture of the app: desks on the left, results on the right. */
function ProductFrame({ roles }: { roles: Role[] }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setT((x) => x + 1), 1800);
    return () => clearInterval(i);
  }, []);
  const desk = ["steward", "compute_auditor", "revenue_assurance", "contract_analyst", "tax_compliance", "ap_matcher", "liaison", "controls_lead"].map((id) => roles.find((r) => r.id === id)).filter(Boolean) as Role[];
  const busy = desk[t % desk.length]?.id;
  const feed = [0, 1, 2, 3].map((k) => FEED[(t + k) % FEED.length]);
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/[0.04] p-2 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] backdrop-blur">
      <div className="overflow-hidden rounded-2xl bg-paper text-ink">
        <div className="flex h-11 items-center gap-3 border-b border-line bg-panel px-4 text-[12.5px]">
          <span className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></span>
          <span className="font-medium">Sarvam AI</span>
          <span className="hidden gap-3 text-ink-3 sm:flex"><span className="text-ink">Agents</span><span>Knowledge graph</span><span>Board</span><span>Rulebook</span><span>Audit</span></span>
          <span className="ml-auto flex items-center gap-1.5 text-ink-3"><span className="relative h-1.5 w-1.5 rounded-full bg-teal ping" /> live</span>
        </div>
        <div className="grid md:grid-cols-[1fr_340px]">
          <div className="canvas-bg p-4 md:p-6">
            <div className="mx-auto mb-4 flex w-fit items-center gap-2.5 rounded-xl border-2 border-saffron bg-panel px-3 py-2 text-left">
              <Pixel role="you" size={34} mood="waiting" />
              <div><div className="text-[12.5px] font-semibold">Your desk</div><div className="text-[11px] font-medium text-saffron">5 waiting for your OK</div></div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {desk.map((r) => {
                const on = r.id === busy;
                return (
                  <div key={r.id} className={cn("rounded-xl border bg-panel p-2.5 text-center transition", on ? "border-teal/60 shadow-md" : "border-line")}>
                    <div className="mx-auto grid h-11 w-11 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${r.color} 14%, var(--paper))` }}>
                      <Pixel role={r.id} color={r.color} size={38} mood={on ? "working" : "idle"} />
                    </div>
                    <div className="mt-1.5 truncate text-[11.5px] font-semibold">{r.name}</div>
                    <div className={cn("text-[10px]", on ? "text-teal" : "text-ink-3")}>{on ? "Working" : "Free"}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="hidden border-l border-line bg-panel p-4 md:block">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["Need you", "5", "text-saffron"], ["Checked", "10", ""], ["Caught", "₹36.4L", "text-leaf"]].map(([l, v, c]) => (
                <div key={l} className="rounded-lg border border-line py-1.5"><div className={cn("text-[14px] font-semibold", c)}>{v}</div><div className="text-[10px] text-ink-3">{l}</div></div>
              ))}
            </div>
            <div className="mt-4 text-[12px] font-medium">Results</div>
            <div className="mt-1.5 space-y-1.5">
              {feed.map((f, k) => {
                const r = roles.find((x) => x.id === f.who);
                return (
                  <div key={`${t}-${k}`} className={cn("flex items-center gap-2 rounded-lg border border-line p-2", k === 0 && "fade-up")}>
                    {r && <Pixel role={r.id} color={r.color} size={24} />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11.5px]">{f.text}</div>
                      <div className={cn("text-[10px]", f.tone === "saffron" ? "text-saffron" : f.tone === "teal" ? "text-teal" : "text-leaf")}>{f.tag}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 rounded-full border border-line px-3 py-2 text-[11.5px] text-ink-3">Ask about your books…</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ connectors (Factory-style logo wall) */

function Connectors({ connectors }: { connectors: Props["connectors"] }) {
  const list = [...connectors, ...connectors];
  return (
    <section className="border-b border-line bg-panel py-14">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="mono-label text-center text-ink-3">Connects to the systems you already run</div>
      </div>
      <div className="relative mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="marquee flex w-max">
          {list.map((c, i) => (
            <div key={i} className="flex w-56 shrink-0 items-center justify-center gap-2.5 border-r border-line py-5">
              <ConnectorMark id={c.id} mono={c.mono} color={c.color} size={30} />
              <span className="text-[15px] font-medium text-ink-2">{c.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ statement + stats (Numeric-style) */

function Statement() {
  return (
    <section id="product" className="bg-panel py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <Eyebrow>Why boa</Eyebrow>
          <h2 className="font-display mt-5 max-w-5xl text-[40px] uppercase leading-[0.95] md:text-[76px]">Stop checking.<br /><span className="text-ink-3">Start deciding.</span></h2>
          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-ink-2">Most finance teams spend their week matching bills to orders, logs to invoices and claims to sales. boa does the matching, writes up what it found, and brings you only the calls that need a person.</p>
        </Reveal>
        <div className="mt-16 grid grid-cols-2 border-t border-line md:grid-cols-4">
          {[
            { v: 4769610, f: (n: number) => `₹${(n / 100000).toFixed(1)}L`, l: "of billing errors caught across the two demo companies’ November books" },
            { v: 42, f: (n: number) => String(Math.round(n)), l: "finance roles to hire from, each with only the tools its seat needs" },
            { v: 11, f: (n: number) => String(Math.round(n)), l: "multiple-choice questions to onboard. No forms, no ambiguity" },
            { v: 100, f: (n: number) => `${Math.round(n)}%`, l: "of agent actions sealed in a tamper-proof audit log" },
          ].map((s, i) => (
            <Reveal key={i} delay={i * 80} className={cn("border-line py-8 pr-6", i % 2 === 0 ? "border-r" : "md:border-r", i < 3 && "md:border-r", i >= 2 && "border-t md:border-t-0", i > 0 && "md:pl-8")}>
              <div className="font-display text-[44px] leading-none md:text-[56px]"><CountUp to={s.v} format={s.f} /></div>
              <div className="mt-3 max-w-[220px] text-[13.5px] leading-snug text-ink-3">{s.l}</div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ bento (Numeric-style cream cards) */

function Bento() {
  return (
    <section className="bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow>The team</Eyebrow>
            <h2 className="font-display mt-4 max-w-3xl text-[36px] leading-[1] md:text-[56px]">One team for every finance workflow.</h2>
            <p className="mt-3 text-[13px] text-ink-3">Figures from the Sarvam AI demo books (simulated).</p>
          </div>
          <Link href="/onboard" className="flex items-center gap-1.5 rounded-full border border-line-2 bg-panel px-4 py-2 text-[14px] hover:border-ink">Build yours <ArrowRight className="h-4 w-4" /></Link>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-6">
          <BentoCard className="md:col-span-4" title="Payables" sub="Three-way match, duplicates, short-pays" art={<MatchArt />} />
          <BentoCard className="md:col-span-2" title="Tax & compliance" sub="GSTR-2B, TDS, MSME 45-day rule" art={<GstArt />} />
          <BentoCard className="md:col-span-3" title="Receivables" sub="Usage vs invoice, collections" art={<BarsArt />} />
          <BentoCard className="md:col-span-3" title="Treasury" sub="Bank recon, cash position" art={<LineArt />} />
          <BentoCard className="md:col-span-6" title="Close & reporting" sub="Checklists, budget vs actual" art={<CloseArt />} />
        </div>
      </div>
    </section>
  );
}

function BentoCard({ title, sub, art, className }: { title: string; sub: string; art: React.ReactNode; className?: string }) {
  return (
    <Reveal className={cn("group flex flex-col overflow-hidden rounded-3xl border border-line bg-[#fbfaf6] p-6 transition hover:shadow-xl", className)}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[13px] font-medium text-violet">{title}</div>
          <div className="mt-1 text-[19px] font-semibold tracking-tight">{sub}</div>
        </div>
        <ArrowUpRight className="h-5 w-5 text-ink-3 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
      </div>
      <div className="mt-6 flex flex-1 items-end">{art}</div>
    </Reveal>
  );
}

function MatchArt() {
  const rows = [["Invoiced", "120 × ₹850", "₹1,02,000", ""], ["Ordered (PO)", "120 × ₹850", "₹1,02,000", "ok"], ["Received (GRN)", "100 units", "−20 units", "bad"], ["Payable", "lower of the three", "₹85,000", "ok"]];
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-line bg-panel text-[12.5px]">
      {rows.map(([a, b, c, t]) => (
        <div key={a} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0">
          <span className={cn("h-2 w-2 rounded-full", t === "bad" ? "bg-rose" : t === "ok" ? "bg-leaf" : "bg-line-2")} />
          <span className="flex-1 font-medium">{a}</span>
          <span className="hidden text-ink-3 sm:block">{b}</span>
          <span className={cn("w-24 text-right tabular-nums", t === "bad" && "text-rose")}>{c}</span>
        </div>
      ))}
      <div className="flex justify-between bg-rose-soft px-4 py-2.5 font-semibold text-rose"><span>Short-pay</span><span>₹17,000</span></div>
    </div>
  );
}
function GstArt() {
  return (
    <div className="w-full space-y-2 text-[12.5px]">
      {[["Annotate Labs", true], ["Pack Pro Industries", true], ["Galaxy Chemicals", false]].map(([n, ok]) => (
        <div key={String(n)} className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2.5">
          <span className={cn("grid h-5 w-5 place-items-center rounded-full", ok ? "bg-leaf-soft text-leaf" : "bg-saffron-soft text-saffron")}>{ok ? <Check className="h-3 w-3" /> : "!"}</span>
          <span className="flex-1">{n}</span>
          <span className="text-ink-3">{ok ? "in 2B" : "hold GST"}</span>
        </div>
      ))}
    </div>
  );
}
/** Usage vs invoice for Sarvam's API customers (Oct 2026), and receivables ageing, from the demo books. */
function BarsArt() {
  const rows = [
    { c: "Meridian Bank", metered: 9050, billed: 8200, note: "₹5,10,000 not billed", bad: true },
    { c: "Nimbus Telecom", metered: 2400, billed: 3000, note: "3,000M commitment", bad: false },
    { c: "Swasthya Health", metered: 1260, billed: 1260, note: "matches", bad: false },
  ];
  const max = 9050;
  const age = [["0–30", 12.56], ["31–60", 5.03], ["61–90", 2.02], ["90+", 0.84]] as const;
  const total = age.reduce((a, [, v]) => a + v, 0);
  return (
    <div className="w-full space-y-3">
      <div className="rounded-2xl border border-line bg-panel p-3.5">
        <div className="mb-2 flex justify-between text-[11px] text-ink-3"><span>API usage · Oct 2026</span><span className="flex gap-3"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet" />metered</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet/30" />invoiced</span></span></div>
        <div className="space-y-2.5">
          {rows.map((r) => (
            <div key={r.c}>
              <div className="flex justify-between text-[12px]"><span className="font-medium">{r.c}</span><span className={r.bad ? "font-medium text-rose" : "text-ink-3"}>{r.note}</span></div>
              <div className="mt-1 space-y-0.5">
                <div className="h-1.5 rounded-full bg-violet" style={{ width: `${(r.metered / max) * 100}%` }} />
                <div className="h-1.5 rounded-full bg-violet/30" style={{ width: `${(r.billed / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 flex justify-between text-[11px] text-ink-3"><span>Receivables ageing</span><span>₹{total.toFixed(1)} Cr</span></div>
        <div className="flex h-2 overflow-hidden rounded-full">
          {age.map(([k, v], i) => <div key={k} style={{ width: `${(v / total) * 100}%`, background: ["#2f9e5b", "#e8b21b", "#e8771b", "#c8372d"][i] }} />)}
        </div>
        <div className="mt-1 flex justify-between text-[10.5px] text-ink-3">{age.map(([k, v]) => <span key={k}>{k}d · ₹{v} Cr</span>)}</div>
      </div>
    </div>
  );
}

/** Sarvam's month-end cash (₹ crore) from the demo books; the April step is the ₹45 Cr raise. */
const CASH: [string, number][] = [["Dec", 92.1], ["Jan", 88.9], ["Feb", 85.7], ["Mar", 78.7], ["Apr", 121.6], ["May", 118.6], ["Jun", 116.3], ["Jul", 114.5], ["Aug", 113.2], ["Sep", 109.4], ["Oct", 109.0], ["Nov", 110.6]];
function LineArt() {
  const W = 300, H = 120, lo = 70, hi = 130;
  const x = (i: number) => 28 + (i / (CASH.length - 1)) * (W - 36);
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (H - 28);
  const d = CASH.map(([, v], i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  return (
    <div className="w-full space-y-3">
      <div className="rounded-2xl border border-line bg-panel p-3.5">
        <div className="flex items-baseline justify-between">
          <div><div className="text-[11px] text-ink-3">Cash · month end</div><div className="text-[18px] font-semibold tabular-nums">₹110.6 Cr</div></div>
          <span className="rounded-full bg-leaf-soft px-2 py-0.5 text-[11px] text-leaf">+₹1.6 Cr in Nov</span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full">
          <defs><linearGradient id="cash-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5b47f5" stopOpacity="0.18" /><stop offset="1" stopColor="#5b47f5" stopOpacity="0" /></linearGradient></defs>
          {[80, 100, 120].map((v) => (
            <g key={v}><line x1={28} x2={W - 8} y1={y(v)} y2={y(v)} stroke="#e7e4dc" /><text x={0} y={y(v) + 3} fontSize={8.5} fill="#8b877d">{v}</text></g>
          ))}
          <path d={`${d} L${x(CASH.length - 1)} ${H - 20} L${x(0)} ${H - 20} Z`} fill="url(#cash-fill)" />
          <path d={d} fill="none" stroke="#5b47f5" strokeWidth={2} strokeLinejoin="round" />
          <circle cx={x(4)} cy={y(121.6)} r={3} fill="#5b47f5" />
          <text x={x(4) + 5} y={y(121.6) - 5} fontSize={8.5} fill="#4b4943">₹45 Cr raise</text>
          {CASH.map(([m], i) => (i % 2 === 0 ? <text key={m} x={x(i)} y={H - 6} fontSize={8.5} fill="#8b877d" textAnchor="middle">{m}</text> : null))}
        </svg>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2.5 text-[12px]">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-leaf-soft text-leaf"><Check className="h-3 w-3" /></span>
        <span className="flex-1">Bank statement reconciled against the books</span>
        <span className="text-ink-3">daily</span>
      </div>
    </div>
  );
}

function CloseArt() {
  const items: [string, string, boolean][] = [["Bank reconciled", "every line tied to an entry", true], ["Payables matched", "bills vs POs and receipts", true], ["GST input credit", "checked against GSTR-2B", true], ["Budget vs actual", "variances explained", false]];
  return (
    <div className="w-full">
      <div className="grid gap-2 sm:grid-cols-4">
        {items.map(([n, sub, d]) => (
          <div key={n} className="flex items-start gap-2.5 rounded-xl border border-line bg-panel px-3 py-2.5 text-[12.5px]">
            <span className={cn("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border", d ? "border-ink bg-ink text-white" : "border-line-2")}>{d ? <Check className="h-3 w-3" /> : null}</span>
            <span><span className="block font-medium">{n}</span><span className="block text-ink-3">{sub}</span></span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3 text-[11.5px] text-ink-3">
        <span>November close</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full w-3/4 rounded-full bg-lime" /></div>
        <span>3 of 4 steps</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ how it works (Ramp-style 4-up) */

function HowItWorks() {
  const steps = [
    { n: "01", t: "Connect", d: "Tally, Zoho, SAP, Sheets, your bank or a database. The Data Steward maps every table and tells you what it couldn’t use." },
    { n: "02", t: "Answer 11 questions", d: "Multiple choice, picked for your category. Each answer says exactly what it changes: a rule, a hire, a limit." },
    { n: "03", t: "Hire your team", d: "Recommended from your data and answers, with a reason for each seat. Add anyone else from 42 roles." },
    { n: "04", t: "Approve what matters", d: "Agents settle small things under your rules and bring you the rest. Approve, reject or say “yes, but…”." },
  ];
  return (
    <section id="how" className="bg-panel py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="text-center">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="font-display mx-auto mt-4 max-w-3xl text-[36px] leading-[1] md:text-[56px]">Five minutes to a working finance team.</h2>
        </Reveal>
        <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 90} className="bg-panel p-7">
              <div className="font-mono text-[13px] text-violet">{s.n}</div>
              <div className="mt-10 text-[20px] font-semibold tracking-tight">{s.t}</div>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{s.d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ explainability */

function Explain() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  const hops = [
    { icon: <Check className="h-3.5 w-3.5" />, c: "bg-ink", t: "Dispute ₹18,60,000 with Yotta", s: "120 hours billed after the node was shut down" },
    { icon: <Scale className="h-3.5 w-3.5" />, c: "bg-saffron", t: "Above every auto-limit", s: "So a person decides" },
    { icon: <FileText className="h-3.5 w-3.5" />, c: "bg-violet", t: "§4.2 · Termination ends billing", s: "“Charges stop when the Customer terminates the instance.”" },
    { icon: <FileSpreadsheet className="h-3.5 w-3.5" />, c: "bg-teal", t: "Instance lifecycle", s: "cluster-instance-lifecycle.csv · terminated 26 Nov, 600 h" },
    { icon: <FileSpreadsheet className="h-3.5 w-3.5" />, c: "bg-teal", t: "Invoice line YTA-2611-L4", s: "gpu-invoice-lines.csv · row 3 · 720 h × ₹15,500" },
  ];
  return (
    <section id="trust" className="relative overflow-hidden bg-night py-24 text-white md:py-32">
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(180deg,transparent,black_30%,black_70%,transparent)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 md:grid-cols-2 md:px-8">
        <Reveal>
          <Eyebrow dark>Explainability</Eyebrow>
          <h2 className="font-display mt-4 text-[36px] leading-[1] md:text-[56px]">Every call comes with its <span className="font-serif-i text-lime">receipts.</span></h2>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-white/60">Open any case and follow the trail: the outcome, the rule that decided it, the contract clause it relied on, and each record down to the exact file and row it was read from.</p>
          <ul className="mt-8 space-y-3 text-[15px] text-white/80">
            {["Which sources disagree, and which one won", "The rule or clause behind the decision", "One click to the raw row in your file"].map((x) => (
              <li key={x} className="flex items-center gap-3"><span className="grid h-5 w-5 place-items-center rounded-full bg-lime text-lime-ink"><Check className="h-3 w-3" /></span>{x}</li>
            ))}
          </ul>
        </Reveal>
        <div ref={ref} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur md:p-8">
          <div className="mono-label text-white/50">Evidence trail · GPU invoice</div>
          <ol className="relative mt-5 space-y-5 border-l border-white/15 pl-6">
            {hops.map((h, i) => (
              <li key={i} className="relative transition-all duration-700" style={{ opacity: seen ? 1 : 0, transform: seen ? "none" : "translateY(10px)", transitionDelay: `${i * 220}ms` }}>
                <span className={cn("absolute -left-[35px] top-0 grid h-6 w-6 place-items-center rounded-full text-white", h.c)}>{h.icon}</span>
                <div className="text-[15px] font-medium">{h.t}</div>
                <div className="text-[13px] text-white/55">{h.s}</div>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-xl bg-black/40 p-3 font-mono text-[11.5px] text-white/60">
            <div className="text-white/35">Line ID,Invoice No,Provider,Node,GPUs,Billed Hours,Rate,Amount</div>
            <div><span className="text-lime">YTA-2611-L4</span>,YTA/26-27/1148,Yotta Shakti Cloud,yta-h100-n17,8,720,15500,11160000</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ control */

function Control() {
  const [choice, setChoice] = useState<null | "approve" | "yes_but" | "reject">(null);
  const log = useMemo(() => {
    const base = [
      { who: "Trade Scheme Analyst", what: "Checked claim CLM-SKD-2611-07 against DMS sales", h: "9f2c…a41" },
      { who: "Controls Lead", what: "Asked Rakesh to decide (₹63,750 above limit)", h: "1be0…77d" },
    ];
    if (choice === "approve") base.push({ who: "Rakesh", what: "Approved: credit 1,650 cases, reject 750", h: "c07a…e19" });
    if (choice === "yes_but") base.push({ who: "Rakesh", what: "Yes, but: allow 5% grace for van sales", h: "5d11…b02" }, { who: "Controls Lead", what: "Proposed rule: scheme claims get 5% grace", h: "e8a4…3c6" });
    if (choice === "reject") base.push({ who: "Rakesh", what: "Rejected: pay the claim in full", h: "77b9…0fa" });
    return base;
  }, [choice]);
  return (
    <section className="bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="max-w-3xl">
          <Eyebrow>Human in the loop</Eyebrow>
          <h2 className="font-display mt-4 text-[36px] leading-[1] md:text-[56px]">Agents can’t approve. Ever.</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-2">A gateway checks every action in code: the agent’s tools, your limits, maker ≠ checker. Your corrections become precedents, and precedents become rules you approve. Try it.</p>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-[1.1fr_1fr]">
          <Reveal className="rounded-3xl border border-line bg-panel p-6">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#fdeaf4]"><Pixel role="trade_scheme" size={42} mood="waiting" holding="paper" /></div>
              <div>
                <div className="text-[12px] font-semibold text-saffron">Needs your OK</div>
                <div className="text-[17px] font-semibold">Credit note for 1,650 of 2,400 cases</div>
              </div>
            </div>
            <p className="mt-3 text-[14px] text-ink-2">Shree Krishna Distributors, Surat claimed 2,400 cases on the winter ice-cream scheme at ₹85 a case. DMS secondary sales show 1,650 sold to retailers, so ₹63,750 isn’t supported.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => setChoice("approve")} className={cn("flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-medium", choice === "approve" ? "bg-ink text-white" : "bg-lime text-lime-ink")}><Check className="h-4 w-4" /> Approve</button>
              <button onClick={() => setChoice("yes_but")} className={cn("flex items-center gap-1.5 rounded-full border px-4 py-2 text-[14px]", choice === "yes_but" ? "border-ink bg-ink text-white" : "border-line-2 hover:border-ink")}><MessageSquareQuote className="h-4 w-4" /> Yes, but…</button>
              <button onClick={() => setChoice("reject")} className={cn("flex items-center gap-1.5 rounded-full border px-4 py-2 text-[14px]", choice === "reject" ? "border-rose bg-rose text-white" : "border-line-2 text-rose hover:border-rose")}><X className="h-4 w-4" /> Reject</button>
            </div>
            {choice === "yes_but" && <div className="fade-up mt-4 rounded-xl bg-violet-soft px-3.5 py-2.5 text-[13.5px]"><span className="font-medium">“Give them 5% grace — DMS misses van sales.”</span> The agent reworks the case and drafts a rule so next month’s claim is handled the same way.</div>}
            {choice === "approve" && <div className="fade-up mt-4 rounded-xl bg-leaf-soft px-3.5 py-2.5 text-[13.5px] text-leaf">Credit note drafted, letter sent, entry booked.</div>}
            {choice === "reject" && <div className="fade-up mt-4 rounded-xl bg-rose-soft px-3.5 py-2.5 text-[13.5px] text-rose">Logged with your reason. Nothing is paid differently.</div>}
          </Reveal>
          <Reveal delay={120} className="rounded-3xl border border-line bg-night p-6 text-white">
            <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-lime" /><span className="mono-label text-white/60">Audit log · sealed</span></div>
            <div className="mt-4 space-y-2 font-mono text-[12px]">
              {log.map((e, i) => (
                <div key={`${choice}-${i}`} className={cn("rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2", i >= 2 && "fade-up")}>
                  <div className="flex justify-between text-white/40"><span>#{1042 + i}</span><span>prev {i ? log[i - 1].h : "0000…000"}</span></div>
                  <div className="mt-0.5 text-white/85"><span className="text-lime">{e.who}</span> · {e.what}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-[12.5px] text-white/50">Each entry is hashed with the one before it. Edit any line and the chain breaks.</div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ roster */

function Roster({ roles }: { roles: Role[] }) {
  const [g, setG] = useState("Payables");
  const list = roles.filter((r) => r.group === g);
  return (
    <section id="agents" className="bg-panel py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow>The roster</Eyebrow>
            <h2 className="font-display mt-4 max-w-3xl text-[36px] leading-[1] md:text-[56px]">{roles.length} roles. Hire the ones you need.</h2>
          </div>
          <p className="max-w-sm text-[15px] text-ink-2">Specialists only show up for companies like yours: no GPU auditor for an agency, no milk-bill checker for a SaaS.</p>
        </Reveal>
        <div className="mt-10 flex flex-wrap gap-2">
          {GROUPS.map((x) => (
            <button key={x} onClick={() => setG(x)} className={cn("rounded-full border px-4 py-1.5 text-[13.5px] transition", g === x ? "border-ink bg-ink text-white" : "border-line-2 text-ink-2 hover:border-ink")}>
              {x} <span className={cn("ml-1 text-[12px]", g === x ? "text-white/60" : "text-ink-3")}>{roles.filter((r) => r.group === x).length}</span>
            </button>
          ))}
        </div>
        <div key={g} className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r, i) => (
            <div key={r.id} className="fade-up flex gap-4 rounded-2xl border border-line p-4 transition hover:border-ink-3 hover:shadow-md" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${r.color} 14%, var(--paper))` }}>
                <Pixel role={r.id} color={r.color} size={48} />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold">{r.name}</div>
                <div className="mt-0.5 text-[13px] leading-snug text-ink-2">{r.role}</div>
                <div className="mt-1.5 text-[12px] text-ink-3">Between cases: {r.duty.toLowerCase()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ office teaser */

function OfficeTeaser({ roles }: { roles: Role[] }) {
  const crew = ["steward", "compute_auditor", "tax_compliance", "ap_matcher", "trade_scheme", "liaison", "controls_lead"].map((id) => roles.find((r) => r.id === id)).filter(Boolean) as Role[];
  return (
    <section className="bg-panel pb-24 md:pb-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="relative overflow-hidden rounded-[28px] bg-[#1b2a3a] px-6 py-12 text-white md:px-14 md:py-16">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[#2a3b2c]" />
          <div className="relative grid items-center gap-10 md:grid-cols-2">
            <div>
              <span className="mono-label text-lime">boa HQ</span>
              <h3 className="font-display mt-3 text-[34px] leading-[1] md:text-[46px]">Spend a day at the office.</h3>
              <p className="mt-4 max-w-md text-[16px] text-white/65">The team walks in at nine, boots up, passes work around, fetches coffee and stops at your desk when something needs a signature.</p>
              <Link href="/office" className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-lime px-5 py-2.5 text-[14px] font-medium text-lime-ink">Visit the office <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="flex flex-wrap items-end justify-center gap-3">
              {crew.map((r, i) => (
                <div key={r.id} className="flex flex-col items-center" style={{ transform: `translateY(${(i % 2) * 14}px)` }}>
                  <Pixel role={r.id} color={r.color} size={64} mood={i % 3 === 0 ? "working" : "idle"} />
                  <span className="mt-1 h-1.5 w-12 rounded-full bg-black/30" />
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ demos */

function Demos({ demos, yours }: { demos: Demo[]; yours: Props["yours"] }) {
  return (
    <section className="bg-paper py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <Eyebrow>Live demos</Eyebrow>
          <h2 className="font-display mt-4 text-[36px] leading-[1] md:text-[56px]">Watch them work right now.</h2>
          <p className="mt-3 text-[14px] text-ink-3">Simulated companies. Every record is made up; not affiliated with Sarvam AI or Amul (GCMMF).</p>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {demos.map((d, i) => (
            <Reveal key={d.id} delay={i * 100}>
              <Link href={`/c/${d.id}`} className="group block h-full rounded-3xl border border-line bg-panel p-7 transition hover:shadow-xl">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-display text-[30px] leading-none">{d.name}</div>
                    <div className="mt-2 text-[14px] text-ink-3">{d.tagline}</div>
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white transition group-hover:bg-lime group-hover:text-lime-ink"><ArrowUpRight className="h-5 w-5" /></span>
                </div>
                <p className="mt-6 text-[15px] leading-relaxed text-ink-2">{d.story}</p>
                <div className="mt-6 flex gap-6 border-t border-line pt-4 text-[13px] text-ink-3">
                  <span><b className="text-ink">{d.agents}</b> agents</span>
                  <span><b className="text-ink">{d.open}</b> open cases</span>
                  <span className="ml-auto flex items-center gap-1.5"><span className="relative h-1.5 w-1.5 rounded-full bg-teal ping" /> running</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        {yours.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="flex items-center gap-1 text-ink-3"><Lock className="h-3.5 w-3.5" /> Your companies:</span>
            {yours.map((c) => <Link key={c.id} href={`/c/${c.id}`} className="rounded-full border border-line-2 bg-panel px-3 py-1.5 hover:border-ink">{c.name} · {c.agents} agents</Link>)}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ faq */

const FAQ = [
  ["Can an agent move money on its own?", "Only inside a rule you approved, and only up to the limit in that rule. Everything else waits for you. Approving is a human-only permission: the gateway refuses it for every agent, and refusals are logged too."],
  ["What data do I need to start?", "Anything you already keep: a Tally or Zoho export, a Google Sheet, a read-only database, PDFs of invoices and contracts. If you have nothing handy, each connector can load a sample export so you can see the team work."],
  ["Which model runs the agents?", "NVIDIA NIM (Nemotron by default) writes explanations, letters and answers. The checks themselves are deterministic code, so the numbers never depend on a model guessing."],
  ["Does it understand Indian tax?", "Yes. GSTR-2B input credit (CGST §16(2)(aa)), TDS sections, the MSME 45-day rule (§43B(h)) and reverse charge on foreign cloud bills are built in."],
  ["Who can see my company?", "Only the browser that onboarded it. The two demo companies are shared so anyone can try them."],
  ["How does it learn?", "When you say “yes, but…” or reject with a note, it becomes a precedent. Repeated precedents become a proposed rule with the evidence attached, and nothing changes until you approve it."],
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="bg-panel py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[1fr_1.4fr] md:px-8">
        <Reveal>
          <Eyebrow>Questions</Eyebrow>
          <h2 className="font-display mt-4 text-[36px] leading-[1] md:text-[52px]">The short answers.</h2>
        </Reveal>
        <div className="border-t border-line">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="border-b border-line">
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-medium">
                {q}
                <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line-2 transition", open === i && "rotate-45 border-ink bg-ink text-white")}><Plus className="h-4 w-4" /></span>
              </button>
              <div className={cn("grid transition-all duration-300", open === i ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]")}>
                <div className="overflow-hidden text-[15px] leading-relaxed text-ink-2">{a}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ final cta + footer */

function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-night py-28 text-center text-white md:py-36">
      <div className="pointer-events-none absolute inset-0">
        <div className="blob-b absolute left-1/2 top-1/2 h-[520px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet/40 blur-[130px]" />
        <div className="blob-c absolute left-[30%] top-[40%] h-[300px] w-[300px] rounded-full bg-lime/20 blur-[100px]" />
        <div className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />
      </div>
      <Reveal className="relative mx-auto max-w-3xl px-5">
        <h2 className="font-display text-[42px] leading-[0.98] md:text-[72px]">Hire your finance team in five minutes.</h2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/60">Connect a source, answer eleven questions, and watch the first cases close.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/onboard" className="flex items-center gap-1.5 rounded-full bg-lime px-6 py-3 text-[15px] font-medium text-lime-ink">Onboard your company <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/c/amul" className="rounded-full border border-white/20 px-6 py-3 text-[15px] text-white/85 hover:border-white/60">See the Amul demo</Link>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Product", [["Live demo", "/c/sarvam"], ["Onboard", "/onboard"], ["Office", "/office"], ["Agents", "#agents"]]],
    ["Workflows", [["Payables", "#product"], ["Receivables", "#product"], ["Tax & GST", "#product"], ["Treasury", "#product"]]],
    ["Trust", [["Explainability", "#trust"], ["Audit log", "#trust"], ["FAQ", "#agents"]]],
  ];
  return (
    <footer className="border-t border-white/10 bg-night text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[13.5px] text-white/50">An autonomous finance team for any company. Built from scratch for a fintech hackathon.</p>
        </div>
        {cols.map(([h, ls]) => (
          <div key={h}>
            <div className="mono-label text-white/40">{h}</div>
            <ul className="mt-4 space-y-2.5 text-[14px] text-white/70">
              {ls.map(([l, href]) => <li key={l}><Link href={href} className="hover:text-white">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-6 font-mono text-[11.5px] text-white/35 md:px-8">
        <span>© 2026 boa · Product ideas inspired by MOA (trymoa.work)</span>
        <span>Sarvam AI and Amul appear as simulated scenarios only</span>
      </div>
    </footer>
  );
}


/* ------------------------------------------------------------------ Bo and the story */

function Bo() {
  const [theme] = useTheme();
  return (
    <div className="fade-up mb-5 flex items-end justify-center gap-3" style={{ animationDuration: "0.8s" }}>
      {theme === "ascii" ? <AsciiBoa className="text-[11px] text-lime" /> : <BoaMascot size={118} />}
      <div className="relative mb-9 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-left text-[13px] text-white/85 backdrop-blur">
        hi, I’m Bo. I watch the books.
        <span className="absolute -left-1.5 bottom-3 h-3 w-3 rotate-45 border-b border-l border-white/20 bg-white/10" />
      </div>
    </div>
  );
}

function Story() {
  const [theme] = useTheme();
  const ascii = theme === "ascii";
  return (
    <section className="border-y border-line bg-paper py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Eyebrow>A short story</Eyebrow>
        <h2 className="font-display mt-3 max-w-3xl text-[34px] leading-[1.02] md:text-[52px]">Why a boa, of all things?</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <Reveal>
            <div className="flex h-full flex-col rounded-3xl border border-line bg-panel p-6">
              <div className="grid h-40 place-items-center rounded-2xl bg-saffron-soft">
                <div className="flex items-end gap-3">
                  <PixelMouse size={52} /><PixelMouse size={40} className="-scale-x-100" /><PixelMouse size={46} />
                </div>
              </div>
              <div className="mono-label mt-5 text-ink-3">once upon a pantry</div>
              <p className="mt-2 text-[16px] leading-relaxed text-ink-2">A farmer kept grain in a barn. Every night, mice took a few kernels. Never enough to notice. Never stopping.</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="flex h-full flex-col rounded-3xl border border-line bg-panel p-6">
              <div className="grid h-40 place-items-center rounded-2xl bg-leaf-soft">
                {ascii ? <AsciiBoa className="text-[10px] text-leaf" /> : <BoaMascot size={150} />}
              </div>
              <div className="mono-label mt-5 text-ink-3">enter Bo</div>
              <p className="mt-2 text-[16px] leading-relaxed text-ink-2">She doesn’t eat the grain. She coils around the barn, watches every corner, and when a mouse shows up she holds still and tells the farmer first.</p>
            </div>
          </Reveal>
          <Reveal delay={240}>
            <div className="flex h-full flex-col rounded-3xl border border-line bg-panel p-6">
              <div className="grid h-40 place-items-center rounded-2xl bg-teal-soft">
                <div className="flex items-end gap-2">
                  {["steward", "ap_matcher", "tax_compliance", "controls_lead"].map((r) => <Pixel key={r} role={r} size={54} mood="working" />)}
                </div>
              </div>
              <div className="mono-label mt-5 text-ink-3">your books, same story</div>
              <p className="mt-2 text-[16px] leading-relaxed text-ink-2">Duplicate bills, overbilling and stuck tax credit are the mice. boa’s agents watch every record, squeeze out the leaks, and never touch a rupee without your OK.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
