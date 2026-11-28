import { handle } from "@/server/http";
import { companies } from "@/server/queries";
import { workspace } from "@/server/session";

export const dynamic = "force-dynamic";
export const GET = handle(async () => ({ companies: await companies(await workspace()) }));
