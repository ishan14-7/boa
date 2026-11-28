import { cookies } from "next/headers";
import { get } from "./db";

/** The visitor's workspace id (set by src/proxy.ts). */
export async function workspace(): Promise<string> {
  return (await cookies()).get("boa_ws")?.value ?? "anon";
}

/** Demo companies are shared; everything else is visible only to the workspace that made it. */
export async function canSee(companyId: string) {
  const c = await get<{ simulated: number; owner: string | null }>("SELECT simulated, owner FROM companies WHERE id = ?", companyId);
  if (!c) return false;
  if (c.simulated) return true;
  return c.owner === (await workspace());
}
