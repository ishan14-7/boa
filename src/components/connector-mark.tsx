import { Landmark } from "lucide-react";
import { LOGOS } from "@/lib/logos";
import { cn } from "@/lib/format";

/** A connector's brand mark on a white tile, or a monogram tile when no mark is available. */
export function ConnectorMark({ id, mono, color, size = 32, className }: { id: string; mono: string; color: string; size?: number; className?: string }) {
  const logo = LOGOS[id];
  if (logo)
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-lg border border-line bg-white", className)} style={{ width: size, height: size }}>
        <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} role="img" aria-label={logo.title}>
          <path d={logo.path} fill={logo.hex} />
        </svg>
      </span>
    );
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg font-bold text-white", className)} style={{ width: size, height: size, background: color, fontSize: size * (mono.length > 2 ? 0.28 : 0.34) }}>
      {id === "bank" ? <Landmark style={{ width: size * 0.5, height: size * 0.5 }} /> : mono}
    </span>
  );
}
