import { handle } from "@/server/http";
import { createPolicy } from "@/server/runtime";

export const POST = handle<{ id: string }>(async (req, { id }) => {
  const body = (await req.json()) as { title: string; kind: string; mode: string; value?: number; bullets?: string[]; template?: string };
  return { id: await createPolicy(id, body) };
});
