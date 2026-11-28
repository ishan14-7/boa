import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Logo } from "@/components/bits";
import { OfficeScene } from "@/components/hq/office/office-scene";
import "../hq.css";

export const metadata: Metadata = {
  title: "boa HQ · a day at the office",
  description: "Watch boa's agents walk in, settle at their desks, and work the books together.",
};

export default function OfficePage() {
  return (
    <div className="min-h-dvh bg-paper">
      <header className="mx-auto flex max-w-[1240px] items-center gap-4 px-5 pt-6 md:px-8">
        <Link href="/"><Logo /></Link>
        <Link href="/" className="ml-auto flex items-center gap-1 text-[14px] text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" /> Home</Link>
        <Link href="/c/sarvam" className="flex items-center gap-1.5 rounded-full bg-lime px-4 py-2 text-[14px] font-medium text-lime-ink">Live demo <ArrowRight className="h-4 w-4" /></Link>
      </header>
      <main className="mx-auto max-w-[1240px] px-5 pb-20 pt-12 md:px-8">
        <span className="mono-label inline-flex items-center gap-2 text-ink-3"><span className="h-1.5 w-1.5 rounded-full bg-violet" /> boa HQ</span>
        <h1 className="font-display mt-4 text-[44px] leading-[1] md:text-[64px]">A day at the office.</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-2">
          The team walks in at nine, boots up, and gets to work: syncing sources, reading cluster logs, closing the books and chasing GST filings. They pass work around and stop at your desk when it matters. Hover a desk to peek at a screen.
        </p>
        <div className="mt-10 overflow-hidden rounded-[24px] border border-line bg-panel p-2 shadow-sm">
          <OfficeScene />
        </div>
      </main>
    </div>
  );
}
