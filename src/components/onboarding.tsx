"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Database, Download, FileSpreadsheet, FileText, Globe, Link2, Loader2, Lock, Search, Sparkles, StickyNote, Upload, Wand2, X } from "lucide-react";
import { AgentAvatar, Logo } from "@/components/bits";
import { KGGraph, type KGNode } from "@/components/graph/kg-graph";
import { ThemeToggle } from "@/components/theme";
import { api } from "@/lib/client";
import { CATEGORIES, CONNECTORS, type Connector, type Question } from "@/lib/catalog";
import { cn } from "@/lib/format";

type Step = "intro" | "data" | "interview" | "team";
const DEMOS = [
  { pack: "sarvam", category: "ai_lab", name: "Sarvam AI", controller: "", website: "", about: "Indic foundation-model lab in Bengaluru; rents GPUs and sells API access" },
  { pack: "amul", category: "dairy_agri", name: "Amul", controller: "Rakesh", website: "", about: "Dairy cooperative in Anand; buys milk from village societies, sells through distributors" },
];
/** One-click answers for the demo replays, so the interview takes seconds on stage. */
const DEMO_ANSWERS: Record<string, Record<string, string[]>> = {
  sarvam: { revenue: ["API usage", "Enterprise licences", "Government / grant funded"], costs: ["GPU compute", "Salaries", "Data labelling"], systems: ["Tally Prime", "Excel / Google Sheets"], banks: ["HDFC Bank", "Foreign bank account"], pains: ["gpu", "usage", "itc", "grants"], approver: ["CFO"], limit: ["100000"], materiality: ["25000"], gst: ["Hold only the GST part"], close: ["1–2 weeks"] },
  amul: { revenue: ["Distributors", "Institutional buyers", "Own retail"], costs: ["Raw milk / produce", "Packaging", "Cold-chain freight"], systems: ["SAP", "Excel / Google Sheets"], banks: ["State Bank of India", "HDFC Bank"], pains: ["quality", "schemes", "freight", "itc"], approver: ["Finance controller"], limit: ["50000"], materiality: ["5000"], gst: ["Hold only the GST part"], close: ["3–7 days"] },
};

const KIND_LABEL: Record<string, string> = {
  gpu_invoice_line: "GPU invoice lines", instance_lifecycle: "Instance lifecycle", provider_meter: "Provider meter", job_log: "Job logs", contract: "Contracts", api_meter: "API usage meter", customer_invoice: "Customer invoices", purchase_invoice: "Purchase bills", gstr2b: "GSTR-2B", po: "Purchase orders", grn: "Goods receipts", scheme_claim: "Scheme claims", secondary_sales: "Secondary sales", milk_bill: "Milk bills", milk_quality: "Lab tests", freight_invoice: "Freight bills", trip_log: "Trip logs", ledger_history: "Past payables", precedent: "Past judgement calls",
};

export function Onboarding() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStepRaw] = useState<Step>((params.get("step") as Step) ?? "intro");
  const [id, setId] = useState<string | null>(params.get("id"));
  const [form, setForm] = useState({ name: "", controller: "", website: params.get("website") ?? "", about: "", category: "" });
  const [pack, setPack] = useState<string | null>(params.get("pack"));
  const setStep = (s: Step, newId = id) => {
    setStepRaw(s);
    if (newId) router.replace(`/onboard?id=${newId}&step=${s}${pack ? `&pack=${pack}` : ""}`);
  };
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [research, setResearch] = useState<any>(null);
  const [sources, setSources] = useState<any[]>([]);
  const [tick, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);

  const start = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ id: string }>("/api/onboard", form);
      setId(r.id);
      setStep("data", r.id);
      bump();
      api(`/api/onboard/${r.id}/research`, {}).then((x) => { setResearch(x); bump(); }).catch(() => setResearch({ inferred: [] }));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const STEPS: [Step, string][] = [["intro", "Company"], ["data", "Connect data"], ["interview", "Questions"], ["team", "Your team"]];
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-panel px-3 md:gap-4 md:px-5">
        <Link href="/" className="shrink-0"><Logo /></Link>
        <div className="flex min-w-0 items-center gap-0.5 text-sm md:gap-1">
          {STEPS.map(([s, l], i) => (
            <span key={s} className={cn("flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 md:px-3", step === s ? "bg-ink text-white" : STEPS.findIndex((x) => x[0] === step) > i ? "text-ink" : "text-ink-3")}>
              <span className="font-mono text-[11px]">{STEPS.findIndex((x) => x[0] === step) > i ? "✓" : i + 1}</span> <span className={cn(step !== s && "hidden md:inline")}>{l}</span>
            </span>
          ))}
        </div>
        <ThemeToggle className="ml-auto" />
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="scroll-thin min-h-0 w-full flex-1 overflow-y-auto bg-panel md:w-[600px] md:flex-none md:shrink-0 md:border-r md:border-line">
          {step === "intro" && (
            <div className="px-5 py-8 md:px-8 md:py-10">
              <h1 className="text-4xl leading-tight" style={{ fontFamily: "var(--font-display)" }}>Tell us who you are.<br />We’ll figure out the rest.</h1>
              <p className="mt-3 text-[15px] text-ink-2">Connect your apps or drop your files, answer a few multiple-choice questions, and pick the teammates you want. About five minutes.</p>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <Field label="Company" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Acme Industries" />
                <Field label="Your name" value={form.controller} onChange={(v) => setForm({ ...form, controller: v })} placeholder="Your name" />
                <Field label="Website (optional)" value={form.website} onChange={(v) => setForm({ ...form, website: v })} placeholder="acme.in" icon={<Globe className="h-4 w-4 text-ink-3" />} />
                <Field label="One line about it (optional)" value={form.about} onChange={(v) => setForm({ ...form, about: v })} placeholder="We make and sell…" />
              </div>
              <div className="mt-6 text-[13px] font-medium">What kind of company is it?</div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CATEGORIES.map((c) => (
                  <button key={c.id} onClick={() => setForm({ ...form, category: c.id })} className={cn("rounded-xl border px-3 py-2.5 text-left transition", form.category === c.id ? "border-ink bg-paper shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-ink-3")}>
                    <div className="text-[13px] font-medium leading-tight">{c.label}</div>
                    <div className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{c.blurb}</div>
                  </button>
                ))}
              </div>
              {err && <div className="mt-3 text-sm text-rose">{err}</div>}
              <button disabled={!form.name.trim() || !form.category || busy} onClick={start} className="mt-6 flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-medium text-white disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Start onboarding
              </button>
              {!form.category && form.name && <div className="mt-2 text-[12px] text-ink-3">Pick a category so the questions and teammates fit your business.</div>}
              <div className="mt-10 rounded-2xl border border-line bg-paper p-4">
                <div className="text-sm font-medium">Or replay a demo company</div>
                <p className="mt-1 text-[13px] text-ink-3">Fills the form and uses that company’s sample files, the same path your own files take. All records are made up.</p>
                <div className="mt-3 flex gap-2">
                  {DEMOS.map((d) => (
                    <button key={d.pack} onClick={() => { setForm({ name: d.name, controller: d.controller, website: d.website, about: d.about, category: d.category }); setPack(d.pack); }} className={cn("rounded-xl border bg-panel px-3 py-2 text-sm", pack === d.pack ? "border-ink" : "border-line hover:border-ink-3")}>
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-[12px] text-ink-3"><Lock className="h-3 w-3" /> Companies you onboard are private to this browser.</p>
            </div>
          )}
          {step === "data" && id && <DataStep id={id} pack={pack} research={research} sources={sources} setSources={setSources} onChange={bump} onNext={() => setStep("interview")} />}
          {step === "interview" && id && <InterviewStep id={id} pack={pack} onChange={bump} onBack={() => setStep("data")} onNext={() => setStep("team")} />}
          {step === "team" && id && <TeamStep id={id} controller={form.controller} onBack={() => setStep("interview")} onDone={() => router.push(`/c/${id}`)} />}
        </div>
        <div className={cn("relative min-w-0 shrink-0 border-t border-line md:flex-1 md:border-t-0", id ? "h-[38vh] md:h-auto" : "hidden md:block")}>
          {id ? <LiveGraph id={id} tick={tick} /> : <EmptyGraph />}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, icon }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; icon?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] text-ink-2">{label}</span>
      <div className="mt-1 flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2.5 focus-within:border-ink-3">
        {icon}
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </div>
    </label>
  );
}

function AgentLine({ color, name, role, children }: { color: string; name: string; role?: string; children: React.ReactNode }) {
  return (
    <div className="fade-up flex gap-3">
      <AgentAvatar role={role} icon="Sparkles" color={color} size={30} />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-ink-3">{name}</div>
        <div className="text-[14px] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ step 2: connect data */

function DataStep({ id, pack, research, sources, setSources, onChange, onNext }: { id: string; pack: string | null; research: any; sources: any[]; setSources: (f: (s: any[]) => any[]) => void; onChange: () => void; onNext: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<Connector | "notes" | null>(null);
  const [val, setVal] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const connected = new Set(sources.map((s) => s.connector).filter(Boolean));

  const send = async (key: string, body: any, connector?: string) => {
    setBusy(key);
    setErr(null);
    try {
      const r = body instanceof FormData ? await fetch(`/api/onboard/${id}/source`, { method: "POST", body }).then(async (x) => { const d = await x.json(); if (!x.ok) throw new Error(d.error); return d; }) : await api<any>(`/api/onboard/${id}/source`, body);
      setSources((s) => [...s, ...r.sources.map((x: any) => ({ ...x, connector }))]);
      setOpen(null);
      setVal("");
      onChange();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const upload = (files: FileList | null, connector?: string) => {
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    send(connector ?? "files", fd, connector);
  };
  const totalRecords = sources.reduce((a, s) => a + (s.profiles?.reduce((b: number, p: any) => b + p.imported, 0) ?? 0), 0);
  const groups = [...new Set(CONNECTORS.map((c) => c.group))];

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <AgentLine role="liaison" color="#e8771b" name="Research agent">
        {research == null ? (
          <span className="flex items-center gap-2 text-ink-3"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading what’s public about you…</span>
        ) : research.inferred?.length ? (
          <>{research.summary ?? "Here’s what I could infer"}. I’ve added {research.inferred.length} unconfirmed facts to your map (dashed).</>
        ) : (
          <>Nothing public to read. Your data and answers will do the work.</>
        )}
      </AgentLine>

      <h2 className="mt-8 text-2xl" style={{ fontFamily: "var(--font-display)" }}>Connect your data</h2>
      <p className="mt-1 text-[14px] text-ink-2">Pick the apps you use. Nothing needs cleaning first; the Data Steward maps every table and tells you what it couldn’t use.</p>

      {pack && (
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-saffron/40 bg-saffron-soft/60 p-3.5">
          <div className="text-[13px]">
            <div className="font-medium">Use the {pack === "amul" ? "Amul" : "Sarvam"} sample pack</div>
            <a href={`/samples/${pack}/manifest.json`} target="_blank" className="flex items-center gap-1 text-[12px] text-ink-3 hover:text-ink"><Download className="h-3 w-3" /> see the files</a>
          </div>
          <button disabled={!!busy || connected.has("pack")} onClick={() => send("pack", { pack }, "pack")} className="flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-[13px] text-white disabled:opacity-50">
            {busy === "pack" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : connected.has("pack") ? <Check className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />} {connected.has("pack") ? "Loaded" : "Load files"}
          </button>
        </div>
      )}

      {groups.map((g) => (
        <div key={g} className="mt-5">
          <div className="mb-2 text-[11.5px] font-medium uppercase tracking-wide text-ink-3">{g}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CONNECTORS.filter((c) => c.group === g).map((c) => {
              const on = connected.has(c.id);
              return (
                <button key={c.id} onClick={() => { setOpen(c); setVal(""); setErr(null); }} className={cn("flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition", on ? "border-leaf/50 bg-leaf-soft/50" : open === c ? "border-ink" : "border-line hover:border-ink-3")}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[11px] font-bold text-white" style={{ background: c.color }}>{c.mono}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium">{c.name}</span>
                    <span className="block text-[10.5px] text-ink-3">{on ? "Connected" : c.how === "sheet" || c.how === "db" ? "Live connect" : "Import export"}</span>
                  </span>
                  {on && <Check className="h-4 w-4 shrink-0 text-leaf" />}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
          onClick={() => fileRef.current?.click()}
          className={cn("flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed px-3 py-3 text-[12.5px] transition", drag ? "border-saffron bg-saffron-soft" : "border-line-2 hover:border-ink-3")}
        >
          {busy === "files" ? <Loader2 className="h-4 w-4 animate-spin text-ink-3" /> : <Upload className="h-4 w-4 text-ink-3" />}
          <span><span className="font-medium">Drop any file</span><span className="block text-[11px] text-ink-3">CSV, Excel, PDF, Tally XML, JSON</span></span>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => upload(e.target.files)} accept=".csv,.tsv,.xlsx,.xls,.pdf,.xml,.json,.txt,.md" />
        </div>
        <button onClick={() => { setOpen("notes"); setVal(""); }} className="flex items-center gap-2 rounded-xl border border-line px-3 py-3 text-left text-[12.5px] hover:border-ink-3">
          <StickyNote className="h-4 w-4 text-ink-3" /><span><span className="font-medium">Paste notes</span><span className="block text-[11px] text-ink-3">SOPs, limits, how close works</span></span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4" onClick={() => setOpen(null)}>
          <div className="pop-in w-full max-w-md rounded-2xl bg-panel p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {open === "notes" ? (
              <>
                <div className="flex items-center justify-between"><h3 className="text-[16px] font-semibold">Paste notes</h3><button onClick={() => setOpen(null)}><X className="h-4 w-4" /></button></div>
                <textarea value={val} onChange={(e) => setVal(e.target.value)} rows={6} placeholder="SOPs, approval limits, how month-end works…" className="mt-3 w-full resize-none rounded-xl border border-line px-3 py-2 text-[13px] outline-none focus:border-ink-3" />
                <button disabled={!val.trim() || !!busy} onClick={() => send("notes", { notes: val })} className="mt-3 flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-[13px] text-white disabled:opacity-40">{busy === "notes" && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Add notes</button>
              </>
            ) : (
              <ConnectDialog c={open} busy={busy} val={val} setVal={setVal} err={err} onClose={() => setOpen(null)}
                onLive={() => send(open.id, open.how === "sheet" ? { sheet: val } : { db: val }, open.id)}
                onFile={(f) => upload(f, open.id)}
                onSample={() => send(open.id, { sample: open.id }, open.id)}
              />
            )}
          </div>
        </div>
      )}
      {err && !open && <div className="mt-3 text-[13px] text-rose">{err}</div>}

      {sources.length > 0 && (
        <div className="mt-7">
          <AgentLine role="steward" color="#5B6CF0" name="Data Steward">
            Mapped {sources.length} source{sources.length > 1 ? "s" : ""} into {totalRecords.toLocaleString("en-IN")} records. Here’s what each table became.
          </AgentLine>
          <div className="mt-3 space-y-2">
            {sources.map((s) => (
              <details key={s.id} className="fade-up rounded-xl border border-line p-3" open={sources.length < 3}>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] font-medium">
                  {s.type === "pdf" || s.type === "text" ? <FileText className="h-4 w-4 text-ink-3" /> : /sqlite|postgres|mysql/.test(s.type) ? <Database className="h-4 w-4 text-ink-3" /> : <FileSpreadsheet className="h-4 w-4 text-ink-3" />}
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="text-[11.5px] font-normal text-ink-3">{s.profiles?.reduce((b: number, p: any) => b + p.imported, 0) ?? 0} records</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-3" />
                </summary>
                {s.profiles?.map((p: any) => (
                  <div key={p.table} className="mt-1.5 pl-6 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-ink-2">{p.table.includes("›") ? p.table.split("›")[1].trim() : p.table}</span>
                      <ArrowRight className="h-3 w-3 text-ink-3" />
                      <span className={cn("rounded-md px-1.5 py-0.5 font-medium", p.mapping.kind ? "bg-leaf-soft text-leaf" : "bg-paper text-ink-3")}>{p.mapping.kind ? KIND_LABEL[p.mapping.kind] ?? p.mapping.kind : "kept for reference"}</span>
                      <span className="text-ink-3">{p.imported} rows</span>
                    </div>
                    {p.issues.map((x: string) => <div key={x} className="mt-0.5 text-[11.5px] text-saffron">• {x}</div>)}
                  </div>
                ))}
                {s.summary && <div className="mt-1 pl-6 text-[12px] text-ink-3">{s.summary}</div>}
              </details>
            ))}
          </div>
        </div>
      )}
      <button onClick={onNext} className="mt-8 flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-medium text-white">
        <ArrowRight className="h-4 w-4" /> {sources.length ? "Continue to questions" : "Skip for now"}
      </button>
    </div>
  );
}

function ConnectDialog({ c, busy, val, setVal, err, onClose, onLive, onFile, onSample }: { c: Connector; busy: string | null; val: string; setVal: (v: string) => void; err: string | null; onClose: () => void; onLive: () => void; onFile: (f: FileList | null) => void; onSample: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl text-[12px] font-bold text-white" style={{ background: c.color }}>{c.mono}</span>
        <div className="flex-1">
          <h3 className="text-[16px] font-semibold">{c.name}</h3>
          <div className="text-[12px] text-ink-3">{c.how === "sheet" || c.how === "db" ? "Connects live, read-only" : "Import an export from the app"}</div>
        </div>
        <button onClick={onClose}><X className="h-4 w-4" /></button>
      </div>
      {(c.how === "sheet" || c.how === "db") && (
        <div className="mt-4">
          <div className="text-[12.5px] text-ink-2">{c.how === "sheet" ? "Sheet link" : "Read-only connection string"}</div>
          <input value={val} onChange={(e) => setVal(e.target.value)} placeholder={c.exportHint} className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 font-mono text-[12px] outline-none focus:border-ink-3" />
          {c.how === "db" && <div className="mt-1 text-[11.5px] text-ink-3">We only list tables and SELECT rows (max 5,000 per table).</div>}
          <button disabled={!val.trim() || !!busy} onClick={onLive} className="mt-2 flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-[13px] text-white disabled:opacity-40">{busy === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />} Connect</button>
        </div>
      )}
      <div className="mt-4 rounded-xl bg-paper p-3">
        <div className="text-[12.5px] font-medium">{c.how === "export" ? "Upload the export" : "Or upload an export"}</div>
        <div className="mt-0.5 text-[12px] text-ink-3">{c.how === "export" ? c.exportHint : "CSV or Excel from the same app."}</div>
        <button disabled={!!busy} onClick={() => ref.current?.click()} className="mt-2 flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-[12.5px] hover:border-ink-3"><Upload className="h-3.5 w-3.5" /> Choose file</button>
        <input ref={ref} type="file" multiple hidden onChange={(e) => onFile(e.target.files)} accept=".csv,.tsv,.xlsx,.xls,.pdf,.xml,.json" />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed border-line-2 p-3">
        <div className="text-[12px] text-ink-3"><span className="font-medium text-ink-2">No account handy?</span> Load a sample {c.name} export shaped for your category, with a few planted problems.</div>
        <button disabled={!!busy} onClick={onSample} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-[12.5px] text-white">{busy === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Use sample</button>
      </div>
      {err && <div className="mt-2 text-[12.5px] text-rose">{err}</div>}
    </>
  );
}

/* ------------------------------------------------------------------ step 3: questions */

type QState = Question & { answer: { values: string[]; other?: string } | null };

function InterviewStep({ id, pack, onChange, onBack, onNext }: { id: string; pack: string | null; onChange: () => void; onBack: () => void; onNext: () => void }) {
  const [qs, setQs] = useState<QState[] | null>(null);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const [effects, setEffects] = useState<Record<string, string>>({});
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    api<{ questions: QState[] }>(`/api/onboard/${id}/interview`).then((r) => {
      setQs(r.questions);
      const first = r.questions.findIndex((q) => !q.answer);
      setI(first < 0 ? r.questions.length : first);
    });
  }, [id]);
  const q = qs?.[i];
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPick(q?.answer?.values ?? []);
    setOther(q?.answer?.other ?? "");
  }, [q]);

  const submit = async (qid: string, values: string[], o?: string) => {
    setBusy(true);
    try {
      const r = await api<any>(`/api/onboard/${id}/interview`, { qid, values, other: o });
      setQs(r.state.questions);
      setEffects((e) => ({ ...e, [qid]: r.effect }));
      onChange();
      return r.state.questions as QState[];
    } finally {
      setBusy(false);
    }
  };
  const next = async () => {
    if (!q) return;
    const list = await submit(q.id, pick, other);
    const n = list.findIndex((x, k) => k > i && !x.answer);
    setI(n < 0 ? list.length : n);
  };
  const autofill = async () => {
    if (!qs || !pack) return;
    setAuto(true);
    let list = qs;
    for (const x of qs) {
      let vals = DEMO_ANSWERS[pack]?.[x.id];
      if (x.id === "msme") vals = [x.options[Math.min(1, x.options.length - 2)]?.id].filter(Boolean) as string[];
      if (!vals) continue;
      list = await submit(x.id, vals.filter((v) => x.options.some((o) => o.id === v)));
    }
    setQs(list);
    setI(list.length);
    setAuto(false);
  };
  if (!qs) return <div className="flex items-center gap-2 px-5 py-10 text-ink-3 md:px-8"><Loader2 className="h-4 w-4 animate-spin" /> Preparing your questions…</div>;
  const answered = qs.filter((x) => x.answer).length;
  const done = i >= qs.length;

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1">
          {qs.map((x, k) => (
            <button key={x.id} onClick={() => setI(k)} title={x.text} className={cn("h-1.5 flex-1 rounded-full transition", k === i ? "bg-ink" : x.answer ? "bg-leaf" : "bg-line")} />
          ))}
        </div>
        <span className="text-[12px] tabular-nums text-ink-3">{answered}/{qs.length}</span>
        {!done && (
          <button
            onClick={async () => { if (pack && !answered) await autofill(); onNext(); }}
            disabled={auto || busy}
            title={pack ? "Fills the answers a typical company would give, then forms your team" : "Skip the rest of the questions"}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-line px-3 py-1 text-[12px] text-ink-2 hover:border-ink-3 hover:text-ink disabled:opacity-40"
          >
            {auto ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Skip to your team <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>
      {pack && !done && (
        <button disabled={auto || busy} onClick={autofill} className="mt-3 flex items-center gap-1.5 rounded-full border border-saffron/50 bg-saffron-soft px-3 py-1 text-[12px]">
          {auto ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3 text-saffron" />} Answer as {pack === "amul" ? "Amul" : "Sarvam"} would
        </button>
      )}

      {!done && q && (
        <div key={q.id} className="fade-up mt-6">
          <div className="flex items-center gap-2 text-[11.5px] text-ink-3">
            <span className={cn("rounded-full px-2 py-0.5 font-medium", q.level === "micro" ? "bg-teal-soft text-teal" : "bg-paper text-ink-2")}>{q.level === "macro" ? "The big picture" : "The details"}</span>
            Question {i + 1} of {qs.length} · {q.kind === "multi" ? "pick all that apply" : "pick one"}
          </div>
          <h2 className="mt-2 text-[22px] font-semibold leading-snug">{q.text}</h2>
          <p className="mt-1 text-[13px] text-ink-3">{q.why}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {q.options.map((o) => {
              const on = pick.includes(o.id);
              return (
                <button
                  key={o.id}
                  onClick={() => setPick((p) => (q.kind === "single" ? [o.id] : o.id === "none" ? (on ? [] : ["none"]) : on ? p.filter((x) => x !== o.id) : [...p.filter((x) => x !== "none"), o.id]))}
                  className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13.5px] transition", on ? "border-ink bg-paper shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-ink-3")}
                >
                  <span className={cn("grid h-4 w-4 shrink-0 place-items-center border", q.kind === "single" ? "rounded-full" : "rounded", on ? "border-ink bg-ink text-white" : "border-line-2")}>{on && <Check className="h-3 w-3" />}</span>
                  {o.label}
                </button>
              );
            })}
          </div>
          {q.other && <input value={other} onChange={(e) => setOther(e.target.value)} placeholder="Something else? Type it here (optional)" className="mt-2 w-full rounded-xl border border-line px-3 py-2 text-[13px] outline-none focus:border-ink-3" />}
          <div className="mt-5 flex items-center gap-2">
            <button disabled={busy || (!pick.length && !other.trim())} onClick={next} className="flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} {q.answer ? "Update" : "Next"}
            </button>
            {i > 0 && <button onClick={() => setI(i - 1)} className="flex items-center gap-1 rounded-xl px-3 py-2.5 text-[13px] text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" /> Previous</button>}
            {!q.answer && <button onClick={() => setI(i + 1)} className="ml-auto text-[12.5px] text-ink-3 hover:text-ink">Skip</button>}
          </div>
        </div>
      )}

      {/* what each answer changed */}
      <div className="mt-8 space-y-2">
        {qs.filter((x) => x.answer).map((x) => (
          <button key={x.id} onClick={() => setI(qs.indexOf(x))} className="fade-up flex w-full gap-3 rounded-xl border border-line px-3 py-2.5 text-left hover:border-ink-3">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
            <div className="min-w-0">
              <div className="text-[12px] text-ink-3">{x.text}</div>
              <div className="text-[13px] font-medium">{[...x.answer!.values.map((v) => x.options.find((o) => o.id === v)?.label ?? v), ...(x.answer!.other ? [x.answer!.other] : [])].join(", ")}</div>
              {effects[x.id] && <div className="mt-0.5 text-[12px] text-teal">{effects[x.id]}</div>}
            </div>
          </button>
        ))}
      </div>

      {done && (
        <div className="fade-up mt-6 rounded-2xl border border-leaf/30 bg-leaf-soft p-4 text-[14px]">
          {answered === qs.length ? "That’s everything." : `${answered} of ${qs.length} answered; that’s enough to start.`} I’ll propose a team from your data and these answers.
          <div className="mt-3 flex gap-2">
            <button onClick={onNext} className="flex items-center gap-2 rounded-xl bg-ink px-4 py-2 text-sm text-white"><ArrowRight className="h-4 w-4" /> Form my team</button>
            <button onClick={onBack} className="rounded-xl px-3 py-2 text-[13px] text-ink-2">Back to data</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ step 4: team */

function TeamStep({ id, controller, onBack, onDone }: { id: string; controller: string; onBack: () => void; onDone: () => void }) {
  const [data, setData] = useState<{ agents: any[]; policies: any[] } | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const [pol, setPol] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [browse, setBrowse] = useState(false);
  useEffect(() => {
    api<any>(`/api/onboard/${id}/team`, {}).then((r) => {
      setData(r);
      setPick(new Set(r.agents.filter((a: any) => a.recommended).map((a: any) => a.archetype)));
      setPol(new Set(r.policies.filter((p: any) => p.origin === "interview").map((p: any) => p.id)));
    });
  }, [id]);
  const groups = useMemo(() => [...new Set((data?.agents ?? []).map((a) => a.group))], [data]);
  if (!data) return <div className="flex items-center gap-2 px-5 py-10 text-ink-3 md:px-8"><Loader2 className="h-4 w-4 animate-spin" /> Reading your data and answers to form a team…</div>;
  const go = async () => {
    setBusy(true);
    await api(`/api/onboard/${id}/finish`, { agents: [...pick], policies: [...pol], controller: controller || undefined });
    onDone();
  };
  const toggle = (a: any) => {
    if (a.required) return;
    setPick((s) => { const n = new Set(s); if (n.has(a.archetype)) n.delete(a.archetype); else n.add(a.archetype); return n; });
  };
  const rec = data.agents.filter((a) => a.recommended);
  const rest = data.agents.filter((a) => !a.recommended && (!q || `${a.name} ${a.role}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <h2 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Your agent team</h2>
      <p className="mt-1 text-[14px] text-ink-2">Recommended from your data and answers. Add anyone else from the catalog. Each teammate gets only the tools its seat needs, and none can approve anything.</p>
      <div className="mt-5 text-[12px] font-medium uppercase tracking-wide text-ink-3">Recommended · {rec.length}</div>
      <div className="mt-2 grid gap-2">
        {rec.map((a) => <AgentPick key={a.archetype} a={a} on={pick.has(a.archetype)} onClick={() => toggle(a)} />)}
      </div>
      <button onClick={() => setBrowse((b) => !b)} className="mt-5 flex w-full items-center justify-between rounded-xl border border-line px-3.5 py-2.5 text-[13.5px] font-medium hover:border-ink-3">
        <span>Browse more teammates <span className="font-normal text-ink-3">· {data.agents.length - rec.length} more for your category</span></span>
        <ChevronDown className={cn("h-4 w-4 transition", browse && "rotate-180")} />
      </button>
      {browse && (
        <div className="mt-3">
          <label className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
            <Search className="h-3.5 w-3.5 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: bank, payroll, refunds…" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          {groups.map((g) => {
            const list = rest.filter((a) => a.group === g);
            if (!list.length) return null;
            return (
              <div key={g} className="mt-4">
                <div className="mb-1.5 text-[11.5px] font-medium uppercase tracking-wide text-ink-3">{g}</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {list.map((a) => <AgentPick key={a.archetype} a={a} on={pick.has(a.archetype)} onClick={() => toggle(a)} compact />)}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {data.policies.length > 0 && (
        <div className="mt-7">
          <div className="text-[15px] font-medium">Starting rules</div>
          <p className="text-[12.5px] text-ink-3">From your answers and your past books. Tick the ones to put in force now; the rest wait in the Rulebook.</p>
          <div className="mt-2 space-y-2">
            {data.policies.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-3 hover:border-ink-3">
                <input type="checkbox" className="mt-1" checked={pol.has(p.id)} onChange={() => setPol((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })} />
                <div>
                  <div className="text-[13.5px] font-medium">{p.title}</div>
                  <div className="text-[12.5px] text-ink-2">{p.description}</div>
                  <div className="mt-0.5 text-[11px] text-ink-3">{p.origin === "interview" ? "From your answers" : "Found in your past books"}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}
      <div className="sticky bottom-0 -mx-5 mt-8 flex items-center gap-2 border-t border-line bg-panel px-5 py-3 md:-mx-8 md:px-8">
        <button onClick={onBack} className="rounded-xl px-3 py-2.5 text-[13px] text-ink-2">Back</button>
        <button disabled={busy || !pick.size} onClick={go} className="ml-auto flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-medium text-white disabled:opacity-40">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Start the team ({pick.size})
        </button>
      </div>
    </div>
  );
}

function AgentPick({ a, on, onClick, compact }: { a: any; on: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button onClick={onClick} className={cn("fade-up flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition", on ? "border-ink bg-panel" : "border-line opacity-75 hover:opacity-100")}>
      <AgentAvatar role={a.archetype} icon={a.icon} color={a.color} size={compact ? 32 : 40} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13.5px] font-semibold">{a.name}</span>
          {a.required && <span className="rounded-full bg-ink px-1.5 py-0.5 text-[10px] text-white">needed for your data</span>}
        </div>
        <div className="text-[12.5px] text-ink-2">{a.role}</div>
        {!compact && <div className="mt-1 text-[12px]"><span className="text-ink-3">Why: </span>{a.reason}</div>}
      </div>
      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md border", on ? "border-ink bg-ink text-white" : "border-line-2")}>{on && <Check className="h-3.5 w-3.5" />}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ live graph */

function LiveGraph({ id, tick }: { id: string; tick: number }) {
  const [g, setG] = useState<{ nodes: KGNode[]; edges: any[] } | null>(null);
  useEffect(() => {
    api<any>(`/api/c/${id}/graph`).then(setG).catch(() => {});
  }, [id, tick]);
  if (!g) return <div className="h-full canvas-bg" />;
  return <KGGraph nodes={g.nodes} edges={g.edges} title="Your company map" subtitle={`${g.nodes.length} entities · grows as you connect data and answer`} compact freshMs={5000} />;
}

function EmptyGraph() {
  return (
    <div className="grid h-full place-items-center canvas-bg">
      <div className="max-w-sm text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ink text-2xl text-white" style={{ fontFamily: "var(--font-display)" }}>?</div>
        <div className="mt-4 text-[15px] font-medium">Your company map grows here</div>
        <div className="mt-1 text-[13px] text-ink-3">Processes, systems, banks, vendors, rules and risks, from your data and your answers.</div>
      </div>
    </div>
  );
}
