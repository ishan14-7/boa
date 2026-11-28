/* eslint-disable @typescript-eslint/no-explicit-any */
import { category, CATEGORIES } from "@/lib/catalog";

/**
 * A sample export for any company: purchase orders, goods receipts, bills,
 * GSTR-2B and six months of past payables, with a few problems planted
 * (short receipt, price above PO, a re-submitted bill, a supplier that hasn't
 * filed GST, one small difference) so a new team has real cases on day one.
 * Physical-goods companies also get a freight contract, bills and GPS trips.
 */
export function samplePack(catId: string | undefined, appName: string, seed = 1) {
  const c = category(catId) ?? CATEGORIES[0];
  const pre = appName.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "EXP";
  const month = "2026-11";
  const gstin = (i: number) => `${["24", "27", "29", "07", "33", "09"][i % 6]}AAB${"CDEFGH"[i % 6]}${1000 + seed * 7 + i}K1Z${i}`;
  const vendors = c.vendors.slice(0, 6);
  const items = c.costs;
  const po: any[] = [];
  const grn: any[] = [];
  const inv: any[] = [];
  const b2b: any[] = [];
  vendors.forEach((v, i) => {
    const poNo = `PO-${pre}-${2100 + i}`;
    const qty = [120, 40, 60, 200, 25, 80][i];
    const price = [850, 4200, 1500, 320, 18000, 2600][i];
    po.push({ po_no: poNo, vendor: v, item: items[i % items.length], qty, unit_price: price });
    // 0: received fewer than billed · 1: billed above PO price
    const received = i === 0 ? qty - 20 : qty;
    grn.push({ grn_no: `GRN-${pre}-${3100 + i}`, po_no: poNo, qty_received: received, date: `${month}-0${3 + i}` });
    const billPrice = i === 1 ? price + 350 : i === 5 ? price + 25 : price; // 5: a small ₹2,000 difference
    const taxable = qty * billPrice;
    const gst = Math.round(taxable * 0.18);
    const no = `${v.split(" ")[0].slice(0, 4).toUpperCase()}/${2026}/${410 + i}`;
    inv.push({ invoice_no: no, vendor: v, gstin: gstin(i), po_no: poNo, date: `${month}-${String(8 + i).padStart(2, "0")}`, item: items[i % items.length], qty, unit_price: billPrice, taxable, gst, total: taxable + gst, msme: i === 3 });
    // 3: supplier hasn't filed this bill in GSTR-1, so it is missing from 2B
    if (i !== 3) b2b.push({ ref: `2B-${pre}-${i + 1}`, invoice_no: no, gstin: gstin(i), taxable, gst });
  });
  // 2: the same bill sent again with the number formatted differently
  const dup = { ...inv[2], invoice_no: inv[2].invoice_no.replace(/\//g, "-").replace(/-0*(\d+)$/, "-0$1"), date: `${month}-21` };
  inv.push(dup);

  const hist: any[] = [];
  const months = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
  months.forEach((m, k) => {
    hist.push({ ref: `H-${pre}-${k * 2 + 1}`, vendor: vendors[k % vendors.length], kind: "three_way", variance: [1200, 3400, 800, 4100, 2600, 1900][k], outcome: "accepted", period: m });
    hist.push({ ref: `H-${pre}-${k * 2 + 2}`, vendor: vendors[(k + 2) % vendors.length], kind: "three_way", variance: [18000, 42000, 9800, 26500, 15000, 61000][k], outcome: "disputed", period: m });
  });

  const groups: { kind: string; table: string; rows: any[] }[] = [
    { kind: "po", table: `${appName} › purchase_orders.csv`, rows: po },
    { kind: "grn", table: `${appName} › goods_receipts.csv`, rows: grn },
    { kind: "gstr2b", table: "GSTR-2B › b2b.xlsx", rows: b2b },
    { kind: "ledger_history", table: `${appName} › payables_history.csv`, rows: hist },
    { kind: "purchase_invoice", table: `${appName} › purchase_bills.csv`, rows: inv },
  ];

  if (c.physical) {
    const tr = c.id === "logistics" ? "Shree Fleet Owners" : c.id === "dairy_agri" ? "Shree Reefer Logistics" : "Shree Logistics";
    groups.push({
      kind: "contract",
      table: "Contracts › transport-agreement.pdf",
      rows: [{ contract_id: `TC-${pre}-1`, counterparty: tr, title: `Transport agreement with ${tr}`, terms: { rate_per_km: 42, surcharge_allowed: false }, clauses: [{ id: "2", title: "Rate", text: "₹42 per km, measured by the vehicle’s GPS." }, { id: "5", title: "No surcharges", text: "No fuel or detention surcharge unless agreed in writing beforehand." }] }],
    });
    const trips = Array.from({ length: 12 }, (_, k) => ({ trip_id: `TRIP-${pre}-${k + 1}`, transporter: tr, period: month, km: [310, 295, 340, 280, 305, 320, 290, 315, 300, 330, 285, 310][k] }));
    groups.push({ kind: "trip_log", table: "Telematics › trips.csv", rows: trips });
    const km = 14 * 305;
    groups.push({ kind: "freight_invoice", table: `${appName} › freight_bills.csv`, rows: [{ invoice_no: `FRT-${pre}-881`, transporter: tr, period: month, trips: 14, km, rate_per_km: 42, surcharge: 6500, amount: km * 42 + 6500, contract_id: `TC-${pre}-1` }] });
  }
  return groups;
}

/** Ready-made events for any onboarded company. Ids are unique per run. */
export function genericScenarios(catId: string | null | undefined) {
  const c = category(catId) ?? CATEGORIES[0];
  const v = c.vendors;
  const item = c.costs[0];
  const list = [
    { id: "gen-short", title: `${v[0]} bills more than arrived`, description: "Invoice for 100 units; the goods receipt shows 80." },
    { id: "gen-dup", title: `${v[1]} sends the same bill twice`, description: "Same amount and PO, invoice number written differently." },
    { id: "gen-price", title: `${v[2]} bills above the PO price`, description: "PO at ₹1,200 per unit, invoice at ₹1,380." },
    ...(c.physical ? [{ id: "gen-freight", title: "Transporter bills extra trips", description: "Freight bill for 9 trips; GPS shows 7, plus a surcharge not in the contract." }] : []),
  ];
  return list.map((s) => ({ ...s, build: (tag: string) => build(s.id, tag) }));

  function build(id: string, tag: string): { kind: string; ext_id: string; data: any }[] {
    const po = `PO-${tag}`;
    const inv = (vendor: string, qty: number, price: number, no: string, gstin: string) => {
      const taxable = qty * price;
      const gst = Math.round(taxable * 0.18);
      return { kind: "purchase_invoice", ext_id: no, data: { invoice_no: no, vendor, gstin, po_no: po, date: "2026-11-24", item, qty, unit_price: price, taxable, gst, total: taxable + gst, msme: false } };
    };
    const b2b = (no: string, gstin: string, qty: number, price: number) => ({ kind: "gstr2b", ext_id: `2B-${no}`, data: { ref: `2B-${no}`, invoice_no: no, gstin, taxable: qty * price, gst: Math.round(qty * price * 0.18) } });
    if (id === "gen-short") {
      const no = `INV-${tag}`;
      return [
        { kind: "po", ext_id: po, data: { po_no: po, vendor: v[0], item, qty: 100, unit_price: 950 } },
        { kind: "grn", ext_id: `GRN-${tag}`, data: { grn_no: `GRN-${tag}`, po_no: po, qty_received: 80, date: "2026-11-22" } },
        b2b(no, "27AABCX1234K1Z5", 100, 950),
        inv(v[0], 100, 950, no, "27AABCX1234K1Z5"),
      ];
    }
    if (id === "gen-dup") {
      const a = `BILL/${tag}/77`, b = `BILL-${tag}-077`;
      return [
        { kind: "po", ext_id: po, data: { po_no: po, vendor: v[1], item, qty: 30, unit_price: 2400 } },
        { kind: "grn", ext_id: `GRN-${tag}`, data: { grn_no: `GRN-${tag}`, po_no: po, qty_received: 30, date: "2026-11-20" } },
        b2b(a, "29AABCY5678K1Z2", 30, 2400),
        inv(v[1], 30, 2400, a, "29AABCY5678K1Z2"),
        inv(v[1], 30, 2400, b, "29AABCY5678K1Z2"),
      ];
    }
    if (id === "gen-price") {
      const no = `INV-${tag}`;
      return [
        { kind: "po", ext_id: po, data: { po_no: po, vendor: v[2], item, qty: 50, unit_price: 1200 } },
        { kind: "grn", ext_id: `GRN-${tag}`, data: { grn_no: `GRN-${tag}`, po_no: po, qty_received: 50, date: "2026-11-21" } },
        b2b(no, "24AABCZ9012K1Z8", 50, 1380),
        inv(v[2], 50, 1380, no, "24AABCZ9012K1Z8"),
      ];
    }
    const tr = "Shree Logistics";
    const trips = Array.from({ length: 7 }, (_, k) => ({ kind: "trip_log", ext_id: `TRIP-${tag}-${k + 1}`, data: { trip_id: `TRIP-${tag}-${k + 1}`, transporter: tr, period: `2026-11-${tag}`, km: 280 + k * 10 } }));
    return [
      { kind: "contract", ext_id: `TC-${tag}`, data: { contract_id: `TC-${tag}`, counterparty: tr, title: `Transport agreement with ${tr}`, terms: { rate_per_km: 42, surcharge_allowed: false }, clauses: [{ id: "2", title: "Rate", text: "₹42 per km, measured by GPS." }, { id: "5", title: "No surcharges", text: "No surcharge unless agreed in writing." }] } },
      ...trips,
      { kind: "freight_invoice", ext_id: `FRT-${tag}`, data: { invoice_no: `FRT-${tag}`, transporter: tr, period: `2026-11-${tag}`, trips: 9, km: 2790, rate_per_km: 42, surcharge: 4500, amount: 2790 * 42 + 4500, contract_id: `TC-${tag}` } },
    ];
  }
}
