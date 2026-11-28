import { handle } from "@/server/http";
import { startCompany } from "@/server/onboarding";
import { workspace } from "@/server/session";

export const POST = handle(async (req) => {
  const body = (await req.json()) as { name: string; website?: string; about?: string; controller?: string; category?: string };
  if (!body.name?.trim()) throw new Error("Company name is required");
  if (!body.category) throw new Error("Pick a category");
  return { id: await startCompany(body, await workspace()) };
});
