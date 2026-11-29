import { Landing } from "@/components/landing/landing";
import { CONNECTORS } from "@/lib/catalog";
import { ARCHETYPES } from "@/server/archetypes";
import { boot, companies } from "@/server/queries";
import { workspace } from "@/server/session";

export const dynamic = "force-dynamic";

const STORY: Record<string, string> = {
  sarvam: "GPU providers bill past shutdown, API usage goes unbilled, and data-labelling vendors file GST late. Seven agents reconcile Yotta, E2E and AWS against cluster logs.",
  amul: "Village society milk bills checked against lab fat and SNF, distributor scheme claims against DMS sales, and reefer freight against GPS trips. Eight agents, one controller.",
};

export default async function Home() {
  await boot();
  const list = await companies(await workspace());
  const demos = list.filter((c) => c.id === "sarvam" || c.id === "amul").map((c) => ({ id: c.id, name: c.name, tagline: c.tagline ?? "", agents: c.agents, open: c.open, story: STORY[c.id] ?? "" }));
  const yours = list.filter((c) => !c.simulated && c.onboarded).map((c) => ({ id: c.id, name: c.name, agents: c.agents }));
  const roles = ARCHETYPES.map((a) => ({ id: a.id, name: a.name, role: a.role, group: a.group, color: a.color, duty: a.duty }));
  const connectors = CONNECTORS.map((c) => ({ id: c.id, name: c.name, mono: c.mono, color: c.color }));
  return <Landing roles={roles} demos={demos} connectors={connectors} yours={yours} />;
}
