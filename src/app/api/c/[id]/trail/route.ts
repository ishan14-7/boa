import fs from "node:fs";
import path from "node:path";
import { get, j } from "@/server/db";
import { handle } from "@/server/http";
import { CANONICAL } from "@/server/domain/records";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Where a demo record lives in the sample files: first file and line that mention its id. */
function locate(companyId: string, ext: string) {
  const dir = path.join(process.cwd(), "public", "samples", companyId);
  if (!/^[a-z]+$/.test(companyId) || !fs.existsSync(dir)) return null;
  for (const f of fs.readdirSync(dir)) {
    if (!/\.(csv|json|xml|md)$/.test(f)) continue;
    const lines = fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/);
    const i = lines.findIndex((l) => l.includes(ext));
    if (i >= 0) return { file: f, row: i + 1, line: lines[i].slice(0, 400), header: f.endsWith(".csv") ? lines[0] : null, url: `/samples/${companyId}/${f}` };
  }
  return null;
}

/**
 * The trail for one record: its fields, the source it came from and the exact
 * file and row. GET ?kind=gpu_invoice_line&ext=YT-1102-4
 */
export const GET = handle<{ id: string }>(async (req, { id }) => {
  const u = new URL(req.url);
  const kind = u.searchParams.get("kind") ?? "";
  const ext = (u.searchParams.get("ext") ?? "").split(",")[0].trim();
  const rec = await get<any>("SELECT * FROM records WHERE company_id = ? AND kind = ? AND ext_id = ?", id, kind, ext);
  if (!rec) return { found: false, kind, ext, label: CANONICAL[kind]?.label ?? kind };
  const data = j<any>(rec.data, {});
  const src = rec.source_id ? await get<any>("SELECT id, type, name, meta, created_at FROM sources WHERE id = ?", rec.source_id) : null;
  const { _file, _row, __history, ...fields } = data;
  void __history;
  const file = _file ? { file: String(_file), row: Number(_row), url: null, line: null, header: null } : locate(id, ext);
  return {
    found: true,
    kind,
    ext,
    label: CANONICAL[kind]?.label ?? kind,
    fields,
    source: src ? { name: src.name, type: src.type, detail: j<any>(src.meta, {}).detail ?? "", connected: src.created_at } : null,
    file,
    imported: rec.created_at,
  };
});
